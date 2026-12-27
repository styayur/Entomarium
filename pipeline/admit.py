"""Apply a hash-bound visual review ledger to the frozen collection, offline."""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor
import argparse
import json
from pathlib import Path
import tempfile

from . import config, intake
from .harvest import benchmark_cases, read, REVIEW, ROOT
from .intake import require, index, rows
from .intake_stage import encode
from .validation.quality import is_near_duplicate, sha256_bytes


def digest(path):
    return sha256_bytes(path.read_bytes())


def data(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2) + '\n').encode()


def lines(records):
    return b''.join((json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode() for x in records)


def prepare(ledger, *, stage=REVIEW, cache=ROOT):
    """Check the entire delta, including re-encoding, before touching tracked files."""
    tax = config.RELEASE_TAXA
    col = read(tax/'col-source.json')
    for file, sha in col['sha256'].items():
        require(digest(tax/file) == sha, 'authority snapshot drift')
    src = intake.ROOT
    taxa = index(rows(src/'taxa.jsonl'), 'id')
    photos = index(rows(src/'photos.jsonl'), 'photo')
    observations = {r['observation'] for r in photos.values()}
    names = {t['name'] for t in taxa.values()}
    aligned = index(rows(tax/'col-match.jsonl'), 'inat')
    keys = {x['target']['key'] for x in aligned.values() if x.get('target')}
    synonyms = [alias for group in read(tax/'col-synonyms.json').values() for alias in group]
    reserved_names = {alias['canonical'] for alias in synonyms}
    reserved_keys = {alias['key'] for alias in synonyms}
    holdouts = benchmark_cases()
    denied = {r['photo'] for r in read(src/'quarantine.json')['excluded'] + holdouts}
    observations.update(r['observation'] for r in holdouts)
    prior = rows(config.DERIVED/'media.jsonl') + rows(src/'additions.jsonl')
    prior_media = index(prior, 'source_photo_id')
    hashes = [m['phash'] for m in prior] + [r['phash'] for r in holdouts]
    shas = {r['sha256_large'] for r in photos.values()} | {r['sha256'] for r in holdouts}
    chosen = []
    for pid, row in index(ledger, 'photo').items():
        require(type(pid) is int and row['decision'] in ('collection','hold')
                and row.get('review') == 'agent_thumbnail', 'unknown decision')
        if row['decision'] != 'collection':
            require(pid not in photos, 'cannot retract a released image via intake')
            continue
        if pid in photos:
            current = photos[pid]
            files = prior_media[str(pid)]['files']
            require(current['sha256_large']==row['sha256'] and current['observation']==row['observation']
                    and current['taxon']==row['taxon'] and files['full_sha256']==row['full']
                    and files['thumb_sha256']==row['thumb'], 'changed prior approval')
            continue
        entry = read(stage/f'candidate-{pid}.json')
        p,m,t,x = (entry[k] for k in ('photo','media','taxon','match'))
        tid = t['id']
        require(p['photo'] == pid and pid not in denied and p['observation'] not in observations
                and tid == p['taxon'] == row['taxon'] and row['observation']==p['observation']
                and t['active'] and not t['provisional'] and t['rank'] == 'species', f'identity {pid}')
        usage = x['usage']
        require(t['name'] not in reserved_names and usage['key'] not in reserved_keys,
                f'frozen synonym conflict {pid}')
        require(not t['unresolved_flags'] and x['exact'] and x['doi']==col['doi'] and x['license']==col['license']
                and usage['status']=='ACCEPTED' and usage['rank']=='SPECIES'
                and p['name']==x['name']==t['name']==usage['canonicalName']
                and all(x['classification'][r] == t['ancestors'][r][1] for r in intake.RANKS),
                f'crosswalk conflict {pid}')
        if tid in taxa:
            match = aligned.get(tid) or {}
            target = match.get('target') or {}
            require(taxa[tid] == dict(t,checked=taxa[tid]['checked']) and match.get('match')=='EXACT'
                    and not match.get('reasons') and not match.get('differences')
                    and match.get('doi')==x['doi'] and target.get('key')==usage['key']
                    and target.get('name')==usage['name'] and target.get('status')=='ACCEPTED',
                    f'prior authority conflict {pid}')
        else:
            require(t['name'] not in names and usage['key'] not in keys, f'duplicate authority {pid}')
            aligned[tid]=dict(match='EXACT',target=usage,doi=x['doi'])
        sha = p['sha256_large']
        require(row['sha256'] == sha and sha not in shas and len(sha)==64 and
                all(c in '0123456789abcdef' for c in sha), 'changed or duplicate input')
        require(is_near_duplicate(m['phash'],hashes) is None, 'byte conflict')
        require(m['files']['full_sha256']==row['full']
                and m['files']['thumb_sha256']==row['thumb'], f'processing drift {pid}')
        chosen.append((p,m,t,x))
        names.add(t['name'])
        keys.add(usage['key'])
        taxa.setdefault(tid,t)
        observations.add(p['observation'])
        shas.add(sha)
        hashes.append(m['phash'])

    def verify(item):
        p,m,_,_ = item
        pid,sha = p['photo'],p['sha256_large']
        path = cache/'sha256'/sha
        require(path.stat().st_size <= 16_000_000, 'excessive original')
        raw = path.read_bytes()
        require(sha256_bytes(raw) == sha, 'byte conflict')
        with tempfile.TemporaryDirectory() as tmp:
            expected = encode(p,raw,m['fetched_at'],Path(tmp))
            require(m == expected, f'processing drift {pid}')
        for role in ('full','thumb'):
            path = Path(m['files'][role+'_webp'])
            require(not (config.APP_ASSETS.parent/path).exists()
                    and digest(stage/path)==m['files'][role+'_sha256'], f'derivative conflict {pid}')

    with ThreadPoolExecutor(max_workers=4) as workers:
        list(workers.map(verify, chosen))
    return chosen


def publish(chosen, *, stage=REVIEW):
    if not chosen:
        return
    src, tax = intake.ROOT, config.RELEASE_TAXA
    col = read(tax/'col-source.json')
    adult = config.DERIVED/'adult-exclusions.json'
    geo = config.DATA/'ecology/geography.json'
    proof = geo.with_name('geography-source.json')
    exclude, g, s = read(adult), read(geo), read(proof)
    evidence = read(tax/'col-evidence-naturalis.json')
    receipts = read(src/'naturalis.json')
    known = set(index(rows(src/'taxa.jsonl'), 'id'))
    new_taxa = []
    matches = []
    files = []
    for p,m,t,x in chosen:
        for role in ('full','thumb'):
            path = Path(m['files'][role+'_webp'])
            files.append((stage/path, config.APP_ASSETS.parent/path))
        m['review'] = dict(status='approved', approved_for=['index','collection'],
            reviewer='Entomarium automated checks and agent visual review',
            notes='Collection only. No expert redetermination or adult key approval.')
        exclude[m['media_id']] = m['review']['notes']
        g['observations'].append(dict(observation=p['observation'],source=m['source_page_url'],
            taxon_id=m['taxon_id'],license=p['observation_license'],checked=p['checked'],
            continent=None,month=None,observer=None,withheld=['pending_screening']))
        s['blocked'][str(p['observation'])] = ['pending_screening']
        use = {k:v for k,v in x['usage'].items() if k not in ('genericName','specificEpithet','formattedName')}
        if t['id'] not in known:
            new_taxa.append(t)
            known.add(t['id'])
            matches.append(dict(inat=t['id'],name=t['name'],doi=x['doi'],match='EXACT',usage=use,target=use,
                differences={},other_exact_or_same_name=[],reasons=[],notes=[],scope='name_and_lineage_match_only'))
        evidence.append(dict(taxon=t['id'],photo=p['photo'],observation=p['observation'],checked=p['checked'],
                             **{k:v for k,v in x.items() if k!='usage'},usage=use))
        receipts.append(dict(photo=p['photo'],observation=p['observation'],taxon=p['taxon'],
            extension=p.get('file_ext','jpg'),checked=p['checked'],sha256=p['sha256_large'],
            usage='collection',review='agent_visual'))
    edits = {geo:data(g),adult:data(dict(sorted(exclude.items()))),src/'naturalis.json':data(receipts),
             tax/'col-evidence-naturalis.json':data(evidence),
             tax/'col-match.jsonl':(tax/'col-match.jsonl').read_bytes()+lines(matches)}
    for i,name in enumerate(('photos','additions')):
        target = src/(name+'.jsonl')
        edits[target] = target.read_bytes() + lines(r[i] for r in chosen)
    edits[src/'taxa.jsonl'] = (src/'taxa.jsonl').read_bytes() + lines(new_taxa)
    s.update(geography_sha256=sha256_bytes(edits[geo]), intake_sha256=sha256_bytes(edits[src/'photos.jsonl']))
    edits[proof] = data(s)
    col['retrieved'] = max(r['checked'] for r in evidence)
    require(col['updates'][-1]['evidence']=='col-evidence-naturalis.json', 'unexpected authority version')
    col['updates'][-1].update(retrieved=col['retrieved'],matched_species=len({r['taxon'] for r in evidence}))
    for name in col['sha256']:
        if tax/name in edits:
            col['sha256'][name] = sha256_bytes(edits[tax/name])
    edits[tax/'col-source.json'] = data(col)
    backup = {p:p.read_bytes() for p in edits}
    copied = []

    def copy_checked(pair):
        original, target = pair
        with target.open('xb') as dest:
            copied.append(target)
            dest.write(original.read_bytes())

    try:
        with ThreadPoolExecutor(max_workers=6) as workers:
            list(workers.map(copy_checked, files))
        for path, content in edits.items():
            path.write_bytes(content)
    except BaseException:
        for path, content in backup.items():
            path.write_bytes(content)
        for path in copied:
            path.unlink(missing_ok=True)
        raise


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ledger', type=Path)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--queue',type=Path)
    args = parser.parse_args()
    stage = args.queue/'review' if args.queue else REVIEW
    selected = prepare(read(args.ledger), stage=stage, cache=args.queue or ROOT)
    if args.write:
        publish(selected, stage=stage)
    print('Applied' if args.write else 'Prepared', len(selected))

