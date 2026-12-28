"""Bind a second visual pass to the existing, byte-verified intake protocol."""
import argparse
import json
from pathlib import Path

from . import admit, config, harvest, intake
from .atlas import ATLAS, validate_atlas
from .validation import quality

VIEWS = config.DATA / 'review/observations.json'


def apply(review, stage, cache, write=False):
    atlas = harvest.read(ATLAS)
    views = intake.index(harvest.read(VIEWS), 'photo')
    plates = harvest.read(ATLAS.with_name('plates.json'))
    protected = harvest.benchmark_cases() + plates
    protected_hashes = [p['phash'] for p in protected]
    protected_bytes = {v for p in protected for k, v in p.items()
                       if k in ('sha256','full','thumb','webpSHA256')}
    ledger = []
    for row in review:
        if row['decision'] != 'collection':
            intake.require(row['decision'] == 'hold' and row['notes'], 'bad review')
            continue
        pid = row['photo']
        candidate = harvest.read(stage / f'candidate-{pid}.json')
        p, m = candidate['photo'], candidate['media']
        intake.require(row['view'] in ('dorsal','ventral','lateral','frontal','oblique','uncertain'), 'bad view')
        intake.require(row['full'] == m['files']['full_sha256'] and row['notes'], 'review changed')
        intake.require(not quality.is_near_duplicate(m['phash'], protected_hashes, 8), f'near protected {pid}')
        intake.require(not protected_bytes.intersection([p['sha256_large'],row['full'],m['files']['thumb_sha256']]),
                       f'protected bytes {pid}')
        ledger.append(dict(photo=pid,observation=p['observation'],taxon=p['taxon'],decision='collection',
            full=row['full'],thumb=m['files']['thumb_sha256'],sha256=p['sha256_large'],review='agent_thumbnail'))
        entry = dict(photo=pid,view=row['view'],full=row['full'])
        if pid in views:
            intake.require(views[pid] == entry, 'conflicting review')
        views[pid] = entry
        for mark in row['marks']:
            tid = mark['trait_id']
            item = dict(id=f'spot.{pid}.{tid}',media_id=m['media_id'],order=m['order'],verification='visual-checked',
                        full_sha256=row['full'],**mark)
            if item not in atlas['hotspots']:
                atlas['hotspots'].append(item)
    chosen = admit.prepare(ledger, stage=stage, cache=cache)
    media = intake.rows(config.DERIVED/'media.jsonl') + intake.rows(intake.ROOT/'additions.jsonl')
    validate_atlas(atlas, media + [m for _,m,_,_ in chosen])
    if write:
        admit.publish(chosen, stage=stage)
        for target, data in ((VIEWS, sorted(views.values(),key=lambda x:x['photo'])), (ATLAS, atlas)):
            target.write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
    print('Applied' if write else 'Prepared',len(chosen),'Total hotspots',len(atlas['hotspots']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review',type=Path)
    parser.add_argument('--queue',type=Path)
    parser.add_argument('--write',action='store_true')
    args = parser.parse_args()
    apply(harvest.read(args.review),args.queue/'review' if args.queue else harvest.REVIEW,
          args.queue or harvest.ROOT,args.write)
