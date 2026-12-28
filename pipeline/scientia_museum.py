"""Supplementary challenge only. Keep catalogue numbers and all views together."""
import hashlib
import json
from pathlib import Path

import requests

from . import biodiversity as bio, harvest
from .validation import quality

ROOT = Path('data/cache/scope')
AUDIT = Path('docs/audit/scientia/prospective')
DATASET = '7e380070-f762-11e1-a439-00145eb45e9a'
read = harvest.read


def museum():
    client = harvest.Client()
    col = bio.catalogue(client)
    existing = read(Path('data/morphology/museum.json'))
    hashes = [r['phash'] for r in existing + read(Path('data/morphology/plates.json'))
              + read(Path('app/public/data/media.json')) + harvest.benchmark_cases()]
    seen = {r['catalogNumber'] for r in existing}
    rows = []
    for name in read(AUDIT/'plan.json')['species']:
        params = dict(datasetKey=DATASET, mediaType='StillImage', scientificName=name, limit=60)
        response = client.get(requests.Request('GET','https://api.gbif.org/v1/occurrence/search',params=params).prepare().url)
        response.raise_for_status()
        for r in sorted(response.json()['results'], key=lambda x: x['key']):
            if (r.get('species') != name or r['datasetKey'] != DATASET or r.get('taxonomicStatus') != 'ACCEPTED'
                    or r['basisOfRecord'] != 'PRESERVED_SPECIMEN' or not r.get('catalogNumber')
                    or r['catalogNumber'] in seen or bio.canonical(r['license']) != bio.CC0):
                continue
            images = [p for p in r['media'] if bio.canonical(p.get('license')) == bio.BY
                      and p.get('rightsHolder') and p['type'] == 'StillImage'
                      and p['identifier'].startswith('https://data.nhm.ac.uk/media/')]
            if len(images) < 2:
                continue
            ref = {k:r[k] for k in ['order','family','genus','species']}
            match = bio.align(client, dict(name=name, unresolved_flags=False,
                                         ancestors={k:(None,v) for k,v in ref.items()}), col)
            if not match['exact']:
                break
            views = []
            for p in images[:4]:
                url = p['identifier']
                dest = ROOT/url.rsplit('/',1)[1]
                if not dest.exists():
                    try:
                        res = requests.get(url, timeout=45)
                        res.raise_for_status()
                        dest.write_bytes(res.content)
                    except requests.RequestException as e:
                        print(type(e).__name__)
                        continue
                raw = dest.read_bytes()
                image = quality.decode(raw)
                if not image:
                    continue
                digest = hashlib.sha256(raw).hexdigest()
                phash = quality.phash(image)
                if quality.is_near_duplicate(phash, hashes, 8) or any(p['sha256']==digest for p in views):
                    continue
                thumb = quality.to_webp_bytes(image, 960, 84)
                (ROOT/(digest+'.webp')).write_bytes(thumb)
                views.append(dict(original=url,sha256=digest,phash=phash,creator=p['rightsHolder'],
                                  license=bio.BY,thumb=hashlib.sha256(thumb).hexdigest()))
            if len(views) < 2:
                continue
            seen.add(r['catalogNumber'])
            hashes.extend(v['phash'] for v in views)
            rows.append(dict(gbif=r['key'],catalogNumber=r['catalogNumber'],occurrenceID=r['occurrenceID'],
                             doi=match['doi'],col=match['usage']['key'],recordLicense=bio.CC0,
                             issues=r['issues'],expected=ref,views=views))
            break
        print('screened',len(rows),flush=True)
        (ROOT/'nhm.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('complete')


if __name__ == '__main__':
    ROOT.mkdir(exist_ok=True)
    museum()

