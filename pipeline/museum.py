"""Rebuild the NHM specimen plates from per-occurrence GBIF metadata and original JPEGs."""
import argparse
import json
import re
from pathlib import Path

from . import config, harvest, intake
from .validation import quality

DATASET = '7e380070-f762-11e1-a439-00145eb45e9a'
RIGHTS = 'The Trustees of the Natural History Museum, London'
CC = 'https://creativecommons.org/licenses/by/4.0/'
LADYBIRD = 'Coccinella septempunctata'
HARLEQUIN = 'Harmonia axyridis'
# Centre and size of the comparison window in the original frame.
REVIEW = {
    '3994000417-1': (LADYBIRD, '014543616', 'ventral', [678, 345, 756],
                     'c92a845f1ab8c654b743cf78fa544c76b5a6068ed67136fcdc3afa96ad7b4a4f'),
    '3993977794': (LADYBIRD, '015054527', 'ventral', [648, 429, 405],
                   'd88650461f570b7d633126342cba6364a72c1b01466cae16c246a5d4281857c7'),
    '3993977794-1': (LADYBIRD, '015054527', 'dorsal', [705, 405, 360],
                     'd81fb1496936ebce3efad0d0cbeb17b922897a3b7c574a3d65c00bed59806039'),
    '3993977794-2': (LADYBIRD, '015054527', 'oblique', [735, 435, 390],
                     '64be4e3ad2b0c72316645ff0ce82a0b5d97032b0efcd1ecc9c53bebd046555bd'),
    '3993996846': (HARLEQUIN, '015058558', 'dorsal', [762, 354, 408],
                   'f624d9303b2c63150f8c1c0f5eca5cba0aca6d9b467e9fe7962037aee333d307'),
    '3387308708': (HARLEQUIN, '013805901', 'dorsal', [729, 387, 420],
                   '113fe402e251429df624f77d210d8f8e63fc06bdff1728e6b1fe765b8a3148f5'),
}


def build(folder, live=False):
    read, require = harvest.read, intake.require
    data, public = config.DATA / 'morphology', config.ROOT / 'app/public'
    archive, tests, plates = read(public/'data/media.json'), harvest.benchmark_cases(), read(data/'plates.json')
    hashes = [m['phash'] for m in archive + tests + plates]
    used = {m['integrity']['sha256_original'] for m in archive}
    used.update(m['files'][k] for m in archive for k in ('thumb_sha256','full_sha256'))
    used.update(m[k] for m in tests for k in ('sha256','thumb','full'))
    used.update(m[k] for m in plates for k in ('sha256','webpSHA256'))
    lineage = {m['name']:m for m in intake.rows(config.DATA/'taxonomy/col-match.jsonl')}
    client = harvest.Client() if live else None
    cache, entries, files = {}, [], {}
    for key, (species, number, view, window, sha) in REVIEW.items():
        oid = int(key.split('-')[0])
        if oid not in cache:
            if client:
                cache[oid] = client.get('https://api.gbif.org/v1/occurrence/' + str(oid)).json()
            else:
                cache[oid] = next(x for x in read(folder/(species+'.json'))['results'] if x['key']==oid)
        r = cache[oid]
        require(r['key']==oid and r['datasetKey']==DATASET and r['institutionCode']=='NHMUK'
                and r['publishingOrgKey']=='19456090-b49a-11d8-abeb-b8a03c50a862'
                and r['collectionCode']=='BMNH(E)' and r['catalogNumber']=='NHMUK'+number
                and r['basisOfRecord']=='PRESERVED_SPECIMEN' and r['occurrenceID']
                and r['license']=='http://creativecommons.org/publicdomain/zero/1.0/legalcode', 'specimen drift')
        col = lineage[species]
        require(r['taxonomicStatus']=='ACCEPTED' and r['species']==species==col['target']['canonicalName']
                and r['scientificName']==r['acceptedScientificName'] and col['target']['status']=='ACCEPTED'
                and col['match']=='EXACT' and not col['differences'] and not col['reasons']
                and [r[k] for k in ('class','order','family','genus')]==[
                    'Insecta','Coleoptera','Coccinellidae',species.split()[0]], 'lineage drift')
        title = number+'_'+{'3994000417-1':'1','3993977794-1':'3','3993977794-2':'1'}.get(key,'2')
        m, = [x for x in r['media'] if x['title']==title]
        require(m['rightsHolder']==RIGHTS and m['license']==CC.replace('https:', 'http:')
                and m['type']=='StillImage' and m['format']=='image/jpeg'
                and re.fullmatch('https://data[.]nhm[.]ac[.]uk/media/[0-9a-f-]{36}',m['identifier']), 'image rights')
        raw = client.get(m['identifier']).content if client else (folder/(key+'.jpg')).read_bytes()
        require(quality.sha256_bytes(raw)==sha and sha not in used, 'unreviewed bytes')
        im = quality.decode(raw)
        require(im and im.size==(1440,1080), 'image size')
        ph = quality.phash(im)
        require(not quality.is_near_duplicate(ph,hashes,8), 'near duplicate')
        hashes.append(ph)
        output = quality.to_webp_bytes(im,1440,88)
        digest = quality.sha256_bytes(output)
        require(digest not in used, 'duplicate WebP')
        used.update([sha,digest])
        path = 'plates/nhm-'+key+'.webp'
        files[path] = output
        entries.append(dict(dataset=DATASET,gbif=oid,occurrenceID=r['occurrenceID'],catalogNumber=r['catalogNumber'],
            recordLicense=r['license'],uncertainties=r['issues'],url='https://www.gbif.org/occurrence/'+str(oid),
            original=m['identifier'],creator=RIGHTS,license=CC,changes='Full-frame WebP, metadata removed',
            view=view,window=window,stage='adult',species=species,col=col['target']['key'],doi=col['doi'],
            identification='museum',path=path,sha256=sha,webpSHA256=digest,phash=ph))
    target = data/'museum.json'
    if live:
        require(entries==read(target), 'source evolution requires review')
    else:
        for rel, blob in files.items():
            (public/rel).write_bytes(blob)
        target.write_bytes((json.dumps(entries,ensure_ascii=False,indent=2)+'\n').encode())
    print(len(entries),'images of',len(cache),'specimens')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true')
    args = parser.parse_args()
    build(config.CACHE/'scientia-gbif',args.live)
