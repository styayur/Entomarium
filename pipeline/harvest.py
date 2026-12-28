"""Local, resumable batch discovery. Only minimal projections enter the queue."""
from __future__ import annotations

import argparse
from collections import Counter
import json
import sqlite3
import tempfile
import time
from threading import Event, Lock
from urllib.parse import urlencode, urlsplit

import requests

from . import config, inat, intake
from .expansion import priority, now, save
from .intake_stage import Session, encode
from .validation import quality

ROOT = config.CACHE / 'harvest'
REVIEW = config.CACHE / 'expansion'


class RateLimit(RuntimeError):
    pass


class SourceUnavailable(RuntimeError):
    """Stop new work after consecutive exhausted retries. Pending jobs remain resumable."""


class Client(Session):
    def __init__(self, stop=None, *, object_limiter=None):
        super().__init__()
        self.next = {}
        self.calls = Counter()
        self.failures = Counter()
        self.stop = stop or Event()
        self.object_limiter = object_limiter

    def get(self, url):
        host = urlsplit(url).hostname
        for attempt in range(config.MAX_RETRIES + 1):
            if self.object_limiter and url.startswith(config.INAT_PHOTO_BASE+'/'):
                self.object_limiter()
            else:
                time.sleep(max(0, self.next.get(host, 0) - time.monotonic()))
            if self.stop.is_set():
                raise SourceUnavailable('Intake paused by a source. Check the last response before resuming.')
            self.next[host] = time.monotonic() + config.MIN_INTERVAL
            self.calls[host] += 1
            try:
                response = self.http.get(url, timeout=(10, config.REQUEST_TIMEOUT), allow_redirects=False, stream=True)
                try:
                    if response.status_code == 429:
                        self.stop.set()
                        raise RateLimit(f"Stop. {host} returned 429. Retry-After: {response.headers.get('Retry-After')}")
                    response.raise_for_status()
                    intake.require(response.status_code == 200, 'unexpected response')
                    limit = 16_000_000 if url.startswith(config.INAT_PHOTO_BASE + '/') else 48_000_000
                    size = response.headers.get('Content-Length')
                    if size:
                        intake.require(0 <= int(size) <= limit, 'response too large')
                    data = bytearray()
                    for part in response.iter_content(65536):
                        intake.require(len(data) + len(part) <= limit, 'response too large')
                        data.extend(part)
                    response._content = bytes(data)
                    response._content_consumed = True
                finally:
                    response.close()
                self.failures[host] = 0
                return response
            except requests.RequestException as exc:
                if exc.response is not None and exc.response.status_code < 500:
                    raise
                if attempt == config.MAX_RETRIES:
                    self.failures[host] += 1
                    if self.failures[host] >= 2:
                        self.stop.set()
                    raise
                time.sleep(config.BACKOFF_BASE * 2**attempt)


def read(path):
    return json.loads(path.read_bytes())


def connect(root=ROOT):
    root.mkdir(exist_ok=True, parents=True)
    db = sqlite3.connect(root / 'jobs.sqlite', timeout=30)
    db.execute('PRAGMA mmap_size=67108864')
    db.executescript("""
        CREATE TABLE IF NOT EXISTS jobs (
            pid INTEGER PRIMARY KEY, oid INTEGER UNIQUE, tid INTEGER, ord INTEGER,
            source TEXT, payload TEXT, state TEXT DEFAULT 'pending', reason TEXT DEFAULT '',
            attempts INTEGER DEFAULT 0, digest TEXT, modified TEXT);
        CREATE TABLE IF NOT EXISTS events (
            stamp TEXT, task TEXT, status TEXT, detail TEXT);
        CREATE TABLE IF NOT EXISTS pages (url TEXT PRIMARY KEY, stamp TEXT, tally TEXT);
    """)
    return db


def event(db, task, status, detail):
    db.execute('INSERT INTO events VALUES(?,?,?,?)', (now(), str(task), status, str(detail)))
    print(now(), task, status, detail, flush=True)


def pending_reviews(frozen):
    # Already published rows are read from the checked intake and media tables.
    # Avoid opening thousands of old staging files on every restart.
    known = {f"candidate-{p['photo']}.json" for p in frozen}
    return [read(p) for p in REVIEW.glob('candidate-*.json') if p.name not in known]


def reserved(candidates=None):
    prior = intake.rows(intake.ROOT / 'photos.jsonl')
    if candidates is None:
        candidates = pending_reviews(prior)
    prior.extend(r['photo'] for r in candidates)
    blocked = read(intake.ROOT / 'quarantine.json')['excluded']
    return {p['photo'] for p in prior + blocked}, {p['observation'] for p in prior}


def historical_cases():
    assets = intake.index(read(config.ROOT/'docs/audit/naturalis/evaluation-v1-assets.json'),'photo')
    historical = [dict(assets.get(row['photo'],{}),**row)
                  for name in ('identification-v1.json','identification-v2.json')
                  for row in read(config.DATA/'review'/name)['cases']]
    return historical


def benchmark_cases(*, prospective=True):
    cases = historical_cases() + read(config.DATA/'review/scientia-sample.json')['cases']
    for name in ('replication', 'transfer'):
        locked = config.DATA/'review'/('scientia-'+name+'.json')
        if locked.is_file():
            cases.extend(read(locked)['cases'])
    if prospective:
        # Preserve the field holdout independently of the staging directory.
        path = config.ROOT / 'docs/audit/scientia/prospective/field.json'
        if path.exists():
            cases.extend(read(path))
    return cases


def enqueue(db, obs, order, url, denied, seen, requested=None):
    if obs['id'] in seen:
        return 'known_observation'
    if (obs.get('taxon') or {}).get('rank') != 'species' or obs.get('num_identification_disagreements'):
        return 'identification'
    if obs.get('license_code') not in config.ALLOWED_RELEASE_LICENSES:
        return 'observation_rights'
    reason = 'no_photo'
    for photo in obs.get('photos') or []:
        pid = photo['id']
        if pid in denied:
            reason = 'reserved'
            continue
        try:
            p = intake.project_photo(obs, pid)
            intake.credit(p)
            intake.require(order == p['order'], 'order')
            if requested and (p['taxon'],p['stage']) != requested:
                return 'stage_or_species_mismatch'
        except (KeyError, ValueError, TypeError) as exc:
            reason = 'invalid_photo_reference' if 'photo reference mismatch' in str(exc) else str(exc).removesuffix(f' {pid}')[:60]
            continue
        result = db.execute('''INSERT OR IGNORE INTO jobs
            (pid,oid,tid,ord,source,payload,modified) VALUES(?,?,?,?,?,?,?)''',
            (pid, obs['id'], p['taxon'], order, url, json.dumps(p), now()))
        return 'queued' if result.rowcount else 'repeated'
    return reason


def discovery_targets(stages=False):
    if not stages:
        orders = priority(intake.rows(config.DERIVED/'media.jsonl') + intake.rows(intake.ROOT/'additions.jsonl'))
        return [(order,order,None) for order in orders]
    report = read(ROOT/'coverage.json')
    orders = {name:k for k,name in intake.ORDERS.items()}
    values = {label:k for k,label in intake.STAGES.items()}
    cycles = {c['taxon_id']:c for c in read(config.ROOT/'app/public/data/ecology.json')['ontogeny']['cycles']}
    targets = []
    for row in report['priorities']:
        if not row.get('missingDocumentedStages') or 'check_name' in row['gaps']:
            continue
        cycle = cycles.get(row['taxon'])
        intake.require(cycle and cycle['id']==row['cycleSource'] and
                       set(row['missingDocumentedStages']) <= set(cycle['stages']), 'unbound stage search')
        for label in row['missingDocumentedStages']:
            targets.append((orders[row['order']],int(row['taxon'].removeprefix('inat:')),values[label]))
    return targets


def discover(db, client, pages, stages=False):
    denied, seen = reserved()
    targets = discovery_targets(stages)
    for page in pages:
        for order, tid, stage in targets:
            params = dict(taxon_id=tid, photos='true', license='cc0,cc-by', photo_license='cc0,cc-by',
                          quality_grade='research', per_page=100, order_by='votes', page=page)
            if stage:
                params.update(term_id=1,term_value_id=stage)
            url = config.INAT_BASE + '/observations?' + urlencode(params)
            if db.execute('SELECT 1 FROM pages WHERE url=?', (url,)).fetchone():
                continue
            try:
                results = client.get(url).json()['results']
                with db:
                    requested=(tid,stage) if stage else None
                    counts = Counter(enqueue(db, o, order, url, denied, seen,requested) for o in results)
                    db.execute('INSERT INTO pages VALUES(?,?,?)', (url, now(), json.dumps(counts)))
                    event(db, url, 'complete', json.dumps(counts))
            except (requests.RequestException, ValueError, KeyError) as exc:
                with db:
                    event(db, url, 'retry', type(exc).__name__)


def plan(db, budget, max_per_species=3, supplement=False, *, staged=None, retry_only=False,
         sizes=None, reservations=()):
    """Round robin by order and by independent observation depth within order."""
    from collections import defaultdict
    species = Counter()
    stages = defaultdict(set)
    depth = Counter()
    frozen = intake.rows(intake.ROOT / 'photos.jsonl')
    if staged is None:
        staged = pending_reviews(frozen)
    # Held, benchmark and undecided records reserve IDs but contribute no coverage.
    existing_observations = set()
    excluded = {r['photo'] for r in read(intake.ROOT/'quarantine.json')['withdrawn']}
    excluded.update(r['photo'] for r in read(config.DATA/'review/observations.json') if r['view']=='trace')
    stage_holds = {r['media'] for r in read(config.DATA/'review/stage-holds.json')}
    for p in frozen:
        if p['photo'] in excluded or p['observation'] in existing_observations:
            continue
        existing_observations.add(p['observation'])
        species[p['taxon']] += 1
        if f"med:{p['photo']}" not in stage_holds:
            stages[p['taxon']].add(p['stage'])
        depth[p['order']] += 1
    # Limit the number in flight without treating any as positive evidence.
    slots = Counter(p['taxon'] for p in reservations)
    denied, seen = reserved(staged)
    # Discovered species remain distinct from accepted coverage. Never reschedule
    # an observation reserved for benchmark assessment.
    holdouts = benchmark_cases()
    seen.update(row['observation'] for row in holdouts)
    denied.update(row['photo'] for row in holdouts)
    aliases = {a['canonical'] for rows in read(config.RELEASE_TAXA/'col-synonyms.json').values() for a in rows}
    coverage = {}
    profiles = {}
    report = ROOT/'coverage.json'
    if report.exists():
        profiles = {r['taxon']:r for r in read(report)['priorities']}
        coverage = {k:r['priority'] for k,r in profiles.items()}
    if supplement:
        intake.require(profiles and max_per_species>1, 'supplement requires coverage and depth > 1')
        usage = {x['inat'] for x in intake.rows(config.RELEASE_TAXA/'col-match.jsonl')
                 if x['match']=='EXACT' and not x.get('reasons') and not x.get('differences')
                 and (x.get('target') or {}).get('status')=='ACCEPTED'}
    groups = defaultdict(list)
    for raw, attempts in db.execute("""SELECT payload, attempts FROM jobs
            WHERE state='retry' OR (state='pending' AND ?=0)
            ORDER BY attempts, pid""", (int(retry_only),)):
        p = json.loads(raw)
        if p['photo'] in denied or p['observation'] in seen or p['name'] in aliases:
            continue
        tid = p['taxon']
        new_stage = bool(p['stage'] and p['stage'] not in stages[tid])
        if supplement:
            profile = profiles.get(f'inat:{tid}')
            if not profile or tid not in usage or 'check_name' in profile['gaps']:
                continue
            # Prefer missing life stages and sexual annotations. No inference from absence.
            label = intake.STAGES.get(p['stage'])
            documented = label in (profile.get('missingDocumentedStages') or [])
            new_sex = bool(p['sex'] and intake.SEX.get(p['sex']) not in profile['sex'])
            size = (sizes or {}).get(p['photo'])
            if size and size < config.MIN_SHORT_SIDE:
                continue
            quality_band = 2 if size and size >= 900 else 1 if size is None or size >= 600 else 0
            gaps = profile['gaps']
            # Rights, community ID, accepted name and independent observation
            # are hard filters. A view gap is an opportunity, never an inferred pose.
            score = (20 * (species[tid] == 1) + 16 * documented + 10 * new_stage
                     + 5 * new_sex + 5 * ('missing_confusion_evidence' in gaps)
                     + 3 * ('views_unreviewed' in gaps or 'single_view_label' in gaps)
                     + quality_band + int(bool(p['stage'])) + int(bool(p['sex'])))
            rank = (-score, -profile['priority'], attempts, -p['photo'])
            groups[tid].append((rank, p))
            continue
        # Give an isolated transient failure one early recovery slot, then
        # prefer untried records to repeatedly failing ones.
        retry_rank = -1 if attempts == 1 else attempts
        groups[tid].append(((retry_rank, -coverage.get(f'inat:{tid}',0), not new_stage, not p['sex'], -p['photo']), p))
    orders = defaultdict(list)
    for tid, rows in groups.items():
        for extra, (rank, p) in enumerate(sorted(rows)):
            place = species[tid] + slots[tid] + extra
            if place < max_per_species:
                orders[p['order']].append(((place, rank), p))
    picks = [(i, depth[oid], oid, p) for oid, items in orders.items()
             for i, (_, p) in enumerate(sorted(items))]
    return [p for _, _, _, p in sorted(picks)[:budget]]


def mark(db, pid, state, reason):
    with db:
        db.execute('UPDATE jobs SET state=?,reason=?,modified=?,attempts=attempts+1 WHERE pid=?',
                   (state, reason, now(), pid))
        event(db, pid, state, reason)


_cache_commit = Lock()


def download(db, client, p, *, root=None):
    pid = p['photo']
    digest, = db.execute('SELECT digest FROM jobs WHERE pid=?', (pid,)).fetchone()
    store = (root or ROOT) / 'sha256'
    store.mkdir(exist_ok=True)
    if digest and len(digest) == 64 and all(ch in 'abcdef0123456789' for ch in digest):
        path = store / digest
        if path.exists() and path.stat().st_size <= 16_000_000 and quality.sha256_bytes(data := path.read_bytes()) == digest:
            return data
    raw = client.get(inat.photo_size_url(pid, 'large', p.get('file_ext', 'jpg'))).content
    intake.require(0 < len(raw) <= 16_000_000, 'invalid image size')
    digest = quality.sha256_bytes(raw)
    with tempfile.NamedTemporaryFile(dir=store, suffix='.part', delete=False) as f:
        part = store / f.name
    try:
        part.write_bytes(raw)
        dest = store / digest
        with _cache_commit:
            if not (dest.is_file() and dest.stat().st_size == len(raw)
                    and quality.sha256_bytes(dest.read_bytes()) == digest):
                part.replace(dest)
    finally:
        part.unlink(missing_ok=True)
    with db:
        db.execute('UPDATE jobs SET digest=? WHERE pid=?', (digest, pid))
    return raw


def project_batch(client, kind, ids):
    """Only intake can isolate missing records. Rechecking the corpus stays strict."""
    keys = sorted(set(ids))
    intake.require(kind in ('taxa', 'observations') and 0 < len(keys) <= 25, 'batch scope')
    url = f"{config.INAT_BASE}/{kind}/" + ','.join(map(str, keys))
    data = intake.index(client.get(url).json()['results'], 'id')
    intake.require(data.keys() <= set(keys), 'unrequested record')
    return data


def process(db, client, budget, max_per_species=3, supplement=False, retry_only=False):
    from .biodiversity import catalogue, align
    from concurrent.futures import ThreadPoolExecutor
    source = catalogue(client)
    client.verify_terms()
    REVIEW.mkdir(exist_ok=True, parents=True)
    staged = pending_reviews(intake.rows(intake.ROOT / 'photos.jsonl'))
    todo = plan(db, budget, max_per_species, supplement, staged=staged, retry_only=retry_only)
    media = intake.rows(config.DERIVED / 'media.jsonl') + intake.rows(intake.ROOT / 'additions.jsonl')
    media += [r['media'] for r in staged]
    originals = {m['integrity']['sha256_original'] for m in media}
    hashes = [m['phash'] for m in media]
    matches = {}
    # One worker for the checklist, one caller for images. Different hosts,
    # each limited independently. Never parallelise requests to the same host.
    registry = Client(client.stop)

    def lookup(t):
        key = json.dumps([source['doi'], t['name'], t['ancestors']], sort_keys=True)
        if key not in matches:
            matches[key] = align(registry, t, source)
        return matches[key]

    with ThreadPoolExecutor(max_workers=1) as pool:
        for start in range(0, len(todo), 25):
            batch = todo[start:start + 25]
            try:
                taxa = project_batch(client, 'taxa', [p['taxon'] for p in batch])
                obs = project_batch(client, 'observations', [p['observation'] for p in batch])
            except (ValueError, KeyError, requests.RequestException) as exc:
                for p in batch:
                    mark(db, p['photo'], 'retry', type(exc).__name__)
                continue
            pending = []
            for p in batch:
                if p['taxon'] not in taxa or p['observation'] not in obs:
                    mark(db, p['photo'], 'hold', 'missing_or_withdrawn')
                    continue
                try:
                    t = intake.project_taxon(taxa[p['taxon']])
                    intake.require(not t['unresolved_flags'] and t['name'] == p['name']
                                   and t['ancestors']['order'][0] == p['order'], 'lineage')
                    fresh = intake.project_photo(obs[p['observation']], p['photo'])
                    intake.require(fresh == p, 'source_changed')
                    t['checked'] = now()
                    pending.append((p, t, pool.submit(lookup, t)))
                except (ValueError, KeyError, TypeError) as exc:
                    mark(db, p['photo'], 'hold', str(exc)[:100])
            for p, t, task in pending:
                pid = p['photo']
                try:
                    match = task.result()
                    intake.require(match['exact'], 'checklist_not_exact')
                    raw = download(db, client, p)
                    sha = quality.sha256_bytes(raw)
                    intake.require(sha not in originals, 'duplicate_sha256')
                    m = encode(p, raw, now(), REVIEW, exclude_hashes=hashes)
                    p.update(checked=t['checked'], sha256_large=sha)
                    url, = db.execute('SELECT source FROM jobs WHERE pid=?', (pid,)).fetchone()
                    save(REVIEW / f'candidate-{pid}.json', dict(photo=p, media=m, taxon=t, match=match,
                         query=url, decision='needs_visual_review'))
                    hashes.append(m['phash'])
                    originals.add(sha)
                    mark(db, pid, 'review', '')
                except requests.RequestException as exc:
                    mark(db, pid, 'retry', type(exc).__name__)
                except (ValueError, KeyError, TypeError) as exc:
                    mark(db, pid, 'hold', str(exc)[:100])
    with db:
        event(db, 'requests', 'complete', json.dumps(client.calls + registry.calls))


def stats(db):
    tally = Counter()
    for row, in db.execute('SELECT tally FROM pages'):
        for label,count in json.loads(row).items():
            tally['invalid_photo_reference' if label.startswith('photo reference mismatch') else label]+=count
    return dict(pages=db.execute('SELECT COUNT(*) FROM pages').fetchone()[0], discovery=tally,
                statuses=dict(db.execute('SELECT state,COUNT(*) FROM jobs GROUP BY state')),
                reasons=dict(db.execute("SELECT reason,COUNT(*) FROM jobs WHERE reason<>'' GROUP BY reason")),
                speciesCandidates=db.execute('SELECT COUNT(DISTINCT tid) FROM jobs').fetchone()[0],
                forReview=db.execute("SELECT COUNT(DISTINCT tid) FROM jobs WHERE state='review'").fetchone()[0])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pages', nargs='+', type=int, choices=range(1, 101))
    parser.add_argument('--budget', type=int, default=0, choices=range(401))
    parser.add_argument('--depth', type=int, choices=range(1, 11), default=3)
    parser.add_argument('--supplement', action='store_true',
                        help='Seek independent observations of already aligned species only')
    parser.add_argument('--retry-only', action='store_true',
                        help='Recheck failed jobs within the selected scope before taking new work')
    parser.add_argument('--documented-stages', action='store_true',
                        help='Limit discovery pages to missing stages cited in published cycles')
    args = parser.parse_args()
    if args.documented_stages and not args.pages:
        parser.error('--documented-stages requires --pages')
    database = connect()
    api = Client()
    if args.pages:
        api.verify_terms()
        discover(database, api, args.pages, args.documented_stages)
    if args.budget:
        process(database, api, args.budget, args.depth, args.supplement, args.retry_only)
    print(json.dumps(stats(database), indent=2))

