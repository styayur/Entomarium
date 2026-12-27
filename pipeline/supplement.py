"""Resumable depth pass. Serial public metadata APIs, bounded AWS Open Data transfers."""
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock, local
import argparse
import time

import requests

from . import config, harvest as h, intake, biodiversity, depth
from .validation import quality


def process(root, budget, limit):
    db = depth.connect(root)
    api = h.Client()
    source = biodiversity.catalogue(api)
    api.verify_terms()
    registry = h.Client(api.stop)
    stage = root/'review'
    stage.mkdir(exist_ok=True)
    photos = intake.rows(intake.ROOT/'photos.jsonl')
    known = {p['photo'] for p in photos}
    pending = [h.read(p) for p in stage.glob('candidate-*.json')
               if int(p.stem.split('-')[1]) not in known]
    held = {row['photo'] for f in (config.ROOT/'docs/audit/naturalis').glob('visual-*.json')
            for row in h.read(f) if row['decision']=='hold'}
    sizes = dict(db.execute('SELECT pid,pixels FROM jobs WHERE pixels IS NOT NULL'))
    todo = h.plan(db,budget,limit,True,staged=pending,sizes=sizes,
                  reservations=[row['photo'] for row in pending if row['photo']['photo'] not in held])
    media = intake.rows(config.DERIVED/'media.jsonl') + intake.rows(intake.ROOT/'additions.jsonl')
    media.extend(r['media'] for r in pending)
    hashes = [m['phash'] for m in media] + [r['phash'] for r in h.benchmark_cases()]
    originals = {m['integrity']['sha256_original'] for m in media}
    frozen = intake.index(intake.rows(intake.ROOT/'taxa.jsonl'),'id')
    # Reuse the immutable checklist version only after fresh lineage verification.
    matches = {x['taxon']:{k:x[k] for k in ('name','url','doi','license','classification','usage','exact')}
               for x in h.read(config.RELEASE_TAXA/'col-evidence-naturalis.json')
               if x['exact'] and x['doi']==source['doi'] and x['license']==source['license']}
    print('planned',len(todo),'pending review',len(pending),flush=True)
    locks = Lock()
    last = 0
    context = local()

    def throttle():
        nonlocal last
        # Limit the public S3 bucket independently, including all retries.
        with locks:
            time.sleep(max(0,last + 0.35 - time.monotonic()))
            last = time.monotonic()

    def fetch(p, existing):
        if not hasattr(context,'client'):
            context.client = h.Client(api.stop,object_limiter=throttle)
        with h.sqlite3.connect(root/'jobs.sqlite',timeout=30) as worker:
            raw = h.download(worker,context.client,p,root=root)
        digest = quality.sha256_bytes(raw)
        intake.require(digest not in originals, 'duplicate_sha256')
        return digest, h.encode(p,raw,h.now(),stage,exclude_hashes=existing)

    def lookup(t):
        if t['id'] not in matches:
            matches[t['id']] = biodiversity.align(registry,t,source)
        return matches[t['id']]

    queue = deque()

    def finish():
        p,t,task,match = queue.popleft()
        pid = p['photo']
        try:
            x = match.result()
            intake.require(x['exact'] and x['name']==p['name'] and
                           all(x['classification'][k]==t['ancestors'][k][1] for k in intake.RANKS),
                           'checklist_not_exact')
            sha,m = task.result()
            intake.require(sha not in originals,'duplicate_sha256')
            intake.require(quality.is_near_duplicate(m['phash'],hashes) is None,'near_duplicate')
            p.update(checked=t['checked'],sha256_large=sha)
            url, = db.execute('SELECT source FROM jobs WHERE pid=?',(pid,)).fetchone()
            h.save(stage/f'candidate-{pid}.json',dict(photo=p,media=m,taxon=t,match=x,
                   query=url,decision='needs_visual_review'))
            originals.add(sha)
            hashes.append(m['phash'])
            h.mark(db,pid,'review','needs_visual_review')
        except requests.RequestException as exc:
            h.mark(db,pid,'retry',type(exc).__name__)
        except (ValueError,KeyError,TypeError) as exc:
            h.mark(db,pid,'hold',str(exc)[:100])

    with ThreadPoolExecutor(max_workers=5) as bucket, ThreadPoolExecutor(max_workers=1) as checklist:
        for start in range(0,len(todo),25):
            batch = todo[start:start+25]
            try:
                taxa = h.project_batch(api,'taxa',[p['taxon'] for p in batch])
                obs = h.project_batch(api,'observations',[p['observation'] for p in batch])
            except (requests.RequestException,ValueError,KeyError) as exc:
                for p in batch:
                    h.mark(db,p['photo'],'retry',type(exc).__name__)
                continue
            for p in batch:
                pid = p['photo']
                try:
                    tid = p['taxon']
                    intake.require(tid in taxa and p['observation'] in obs,'missing_or_withdrawn')
                    t = intake.project_taxon(taxa[tid])
                    intake.require(not t['unresolved_flags'] and t['name']==p['name'] and
                        dict(t,checked=frozen[tid]['checked'])==frozen[tid],'lineage')
                    intake.require(intake.project_photo(obs[p['observation']],pid)==p, 'source_changed')
                    t['checked'] = h.now()
                    queue.append((p,t,bucket.submit(fetch,p,hashes[:]),checklist.submit(lookup,t)))
                except (ValueError,KeyError,TypeError) as exc:
                    h.mark(db,pid,'hold',str(exc)[:100])
                if len(queue)>=45:
                    finish()
        while queue:
            finish()
    print(h.stats(db),flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--queue',type=Path,default=h.ROOT)
    parser.add_argument('--depth',type=int,choices=range(2,7),default=3)
    parser.add_argument('--budget',type=int,default=400)
    args = parser.parse_args()
    process(args.queue,args.budget,args.depth)
