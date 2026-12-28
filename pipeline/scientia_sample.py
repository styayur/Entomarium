"""Select the independent, ID-blinded image pass from a sealed intake ledger."""
import argparse
import hashlib
import json
from collections import defaultdict
from itertools import zip_longest
from pathlib import Path

from . import config, harvest, intake
from .validation import quality

FROZEN = config.DATA / 'review/scientia-sample.json'


def select(batch, folder, *, additional=(), prefix='S'):
    archive = harvest.read(config.ROOT / 'app/public/data/media.json')
    previous = harvest.historical_cases() + list(additional)
    plates = harvest.read(config.DATA / 'morphology/plates.json') + harvest.read(config.DATA / 'morphology/museum.json')
    hashes = [r['phash'] for r in archive + previous + plates]
    quarantine = harvest.read(intake.ROOT / 'quarantine.json')
    blocked = previous + quarantine['excluded'] + quarantine['withdrawn']
    denied = {r['photo'] for r in blocked} | {int(m['source_photo_id']) for m in archive}
    seen = {r.get('observation') for r in blocked} | {int(m['source_record_id']) for m in archive}
    digests = {m['integrity']['sha256_original'] for m in archive}
    digests.update(m['files'][v+'_sha256'] for m in archive for v in ('thumb', 'full'))
    digests.update(r[k] for r in previous for k in ('sha256','full','thumb'))
    digests.update(p[k] for p in plates for k in ('sha256','webpSHA256'))
    orders = defaultdict(list)
    rejected = {}
    for pid in batch:
        entry = harvest.read(harvest.REVIEW / f'candidate-{pid}.json')
        p, m, t, x = [entry[k] for k in ('photo', 'media', 'taxon', 'match')]
        intake.require(p['photo'] == pid and p['checked'] > '2026-12-27T19:06:56+00:00'
                       and p['grade'] == 'research' and not p['disagreements']
                       and {p['license'], p['observation_license']} <= {'cc0','cc-by'}
                       and t['active'] and not t['provisional'] and not t['unresolved_flags']
                       and x['exact'] and x['usage']['status'] == 'ACCEPTED'
                       and x['usage']['rank'] == 'SPECIES' and p['name'] == x['usage']['canonicalName'] == t['name']
                       and all(x['classification'][r] == v[1] for r,v in t['ancestors'].items()), str(pid))
        sha = p['sha256_large']
        full, thumb = (m['files'][i+'_sha256'] for i in ('full', 'thumb'))
        if pid in denied or p['observation'] in seen or digests.intersection([sha,full,thumb]) or (
                quality.is_near_duplicate(m['phash'], hashes, 8)):
            rejected[pid] = 'overlap'
            continue
        hashes.append(m['phash'])
        seen.add(p['observation'])
        denied.add(pid)
        digests.update([sha,full,thumb])
        expected = {r:x['classification'][r] for r in ('family','genus','species')}
        orders[m['order']].append(dict(suite='scientia', photo=pid, observation=p['observation'], sha256=sha,
            full=full, thumb=thumb, phash=m['phash'], license=p['license'], recordLicense=p['observation_license'],
            credit=m['attribution']['creator'], source=m['source_page_url'], image=m['source_original_url'].replace('/original.', '/large.'),
            checked=p['checked'], col=x['usage']['key'], expected=dict(order=m['order'], **expected)))
    ranked = [sorted(orders[k], key=lambda r:hashlib.sha256(('scientia-1/'+r['sha256']).encode()).digest())
              for k in sorted(orders)]
    selected = {}
    for group in zip_longest(*ranked):
        for item in group:
            if item:
                selected.setdefault(item['col'], item)
    cases = list(selected.values())[:64]
    folder.mkdir(exist_ok=True, parents=True)
    for i, row in enumerate(cases, 1):
        row['case'] = f'{prefix}{i:03}'
        for role in ['full','thumb']:
            path = harvest.REVIEW / 'assets' / ('thumbs' if role=='thumb' else 'full') / f"med_{row['photo']}.webp"
            raw = path.read_bytes()
            intake.require(quality.sha256_bytes(raw) == row[role], 'derivative changed')
            if role == 'full':
                (folder / (row['case']+'.webp')).write_bytes(raw)
        intake.require(quality.sha256_bytes((harvest.ROOT/'sha256'/row['sha256']).read_bytes()) == row['sha256'], 'source changed')
    return dict(frame=batch, excluded=rejected, cases=cases)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ledger', type=Path)
    args = parser.parse_args()
    batch = [int(line.split()[1]) for line in args.ledger.read_text().splitlines() if ' review ' in line]
    output = select(batch, config.CACHE / 'scientia-blind')
    raw = (json.dumps(output, ensure_ascii=False, indent=2)+'\n').encode()
    if FROZEN.exists():
        intake.require(FROZEN.read_bytes().replace(b'\r\n',b'\n') == raw, 'sample changed')
    else:
        with FROZEN.open('xb') as f:
            f.write(raw)
    print('Observations',len(output['cases']),'SHA256',quality.sha256_bytes(raw))
