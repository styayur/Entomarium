"""Target independent records of already aligned species, retaining the harvest queue."""
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode
import argparse
import json
import requests

from . import config, intake, harvest as h


def discover(db, client, group_size, page=1):
    client.verify_terms()
    profiles = h.read(h.ROOT/'coverage.json')['priorities']
    taxa = {t['id']: t for t in intake.rows(intake.ROOT/'taxa.jsonl')}
    counts = dict(db.execute("SELECT tid,count(*) FROM jobs WHERE state IN ('pending','retry') GROUP BY tid"))
    eligible = {int(r['taxon'][5:]): r for r in profiles if 'check_name' not in r['gaps']
                and r['observations'] < 4}
    denied, seen = h.reserved([])
    for row in h.benchmark_cases():
        denied.add(row['photo'])
        seen.add(row['observation'])
    # Freeze the plan across restarts. A common species must not monopolise a query.
    path = Path(db.execute('PRAGMA database_list').fetchone()[2]).parent/f'targets-{group_size}-{page}.json'
    if path.exists():
        targets = h.read(path)
    else:
        targets = sorted(eligible, key=lambda tid: (eligible[tid]['observations'], min(5,counts.get(tid,0)),
                         -eligible[tid]['priority'], tid))
        h.save(path,targets)
    for start in range(0,len(targets),group_size):
        ids = [tid for tid in targets[start:start+group_size] if tid in eligible]
        if not ids:
            continue
        params = dict(taxon_id=','.join(map(str,ids)), photos='true', license='cc0,cc-by',
                      photo_license='cc0,cc-by', quality_grade='research', per_page=min(100,group_size*12),
                      order_by='votes',page=page)
        url = config.INAT_BASE+'/observations?'+urlencode(params)
        if db.execute('SELECT 1 FROM pages WHERE url=?',(url,)).fetchone():
            continue
        try:
            results = client.get(url).json()['results']
            tally = Counter()
            with db:
                for obs in results:
                    tid = (obs.get('taxon') or {}).get('id')
                    if tid not in ids:
                        tally['out_of_scope'] += 1
                        continue
                    state = h.enqueue(db,obs,taxa[tid]['ancestors']['order'][0],url,denied,seen)
                    tally[state] += 1
                    if state == 'queued':
                        # Keep size, never coordinates or unfiltered source records.
                        for photo in obs['photos']:
                            size = photo.get('original_dimensions') or {}
                            dims = (size.get('width'),size.get('height'))
                            if all(type(n) is int and n>0 for n in dims):
                                db.execute('UPDATE jobs SET pixels=? WHERE pid=? AND oid=?',
                                           (min(dims),photo['id'],obs['id']))
                db.execute('INSERT INTO pages VALUES (?,?,?)',(url,h.now(),json.dumps(tally)))
                h.event(db, start,'page',json.dumps(tally))
        except (requests.RequestException,ValueError,KeyError) as exc:
            with db:
                h.event(db,url,'retry',type(exc).__name__)


def connect(folder):
    db = h.connect(folder)
    if 'pixels' not in {r[1] for r in db.execute('PRAGMA table_info(jobs)')}:
        db.execute('ALTER TABLE jobs ADD COLUMN pixels INTEGER')
    return db


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--queue',type=Path,default=h.ROOT)
    parser.add_argument('--group',type=int,choices=range(1,11),default=6)
    parser.add_argument('--page',type=int,default=1)
    args=parser.parse_args()
    db=connect(args.queue)
    discover(db,h.Client(),args.group,args.page)
    print(h.stats(db))
