"""Rebuild supplementary teaching plates from reviewed Commons renditions.

Run with the cache folder containing File.jpg and File.jpg.json (MediaWiki
imageinfo with iiprop=url|extmetadata|size|sha1 and iiurlwidth=1280).
These author identifications are never research-grade observations.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit

from . import config
from .biodiversity import BY, canonical
from .harvest import benchmark_cases, read
from .intake import require
from .validation import quality

# Page, reviewed thumbnail digest, name, stage, view, visible region in source pixels
REVIEW = {
    191694098: ('cf6b320393869a7040cd6c8dbbec43c6de3bd0c63bade59d9d8ceb40c7b14a68',
                'Vanessa cardui', 'adult', 'dorsal', 'forewing', [750, 362, 45]),
    198727213: ('cacdf0151073f58bb80a123c0a675fd13baad556eedbbdabbf91d99e4695369f',
                'Coccinella septempunctata', 'adult', 'frontal', 'compound', [150, 191, 33]),
    198727214: ('70fa27767f0afda20b960550ea2714204e34ead7a0daf01445b94043d1624e8e',
                'Coccinella septempunctata', 'adult', 'detail', 'elytra', [447, 228, 66]),
    123919068: ('5903bd1935df5e8a94a58b087df974fcbff54b8566d669391f878bdc21812e3a',
                'Harmonia axyridis', 'adult', 'dorsal', 'pronotum', [1030, 276, 19]),
    118388246: ('e42d31a3287586731bbb4130dbc04ec1290c8e495ebdf0d4924c87e0684b2133',
                'Harmonia axyridis', 'larva', 'lateral', 'larva', [739, 515, 87]),
    159829163: ('f6aec12c242367684d6dc5530d9b82d01d846956fc445f2a8b3b5f18ca34ca57',
                'Vanessa cardui', 'adult', 'dorsal', 'club', [828, 165, 20]),
    192427285: ('106b3a3beadf42785d6b5e8e4c37651336339d12dbbdb468d68b3c55540db2da',
                'Harmonia axyridis', 'adult', 'dorsal', 'elytra', [888, 362, 38]),
}


def project(page, raw, lineage, hashes, digests):
    pid = page['pageid']
    digest, species, stage, view, trait, circle = REVIEW[pid]
    info, = page['imageinfo']
    fields = {k: v['value'] for k, v in info['extmetadata'].items()}
    require(fields['License'] == 'cc-by-4.0' and canonical(fields['LicenseUrl']) == BY
            and not fields.get('Restrictions'), 'rights drift')
    author = {191694098: 'Alexkom000', 198727213: 'Eryk Dominikowski',
              198727214: 'Eryk Dominikowski'}.get(pid, 'Flocci Nivis')
    user = 'FlocciNivis' if author == 'Flocci Nivis' else author
    require('>Own work</span>' in fields['Credit'] and fields['Artist'] ==
            f'<a href="//commons.wikimedia.org/wiki/User:{user.replace(" ", "_")}" '
            f'title="User:{user}">{author}</a>', 'author drift')
    require(species in fields['ImageDescription'] and species in page['title'], 'name drift')
    url = info['thumburl']
    require(urlsplit(url).netloc in ('thumb.wikimedia.org', 'upload.wikimedia.org') and url.startswith('https://')
            and info['descriptionurl'].startswith('https://commons.wikimedia.org/wiki/File:')
            and page['title'][5:].replace(' ', '_') == unquote(info['descriptionurl'].split('File:')[1]), 'source drift')
    match = lineage[species]
    require(match['match'] == 'EXACT' and not match['differences'] and not match['reasons']
            and match['target']['status'] == 'ACCEPTED' and match['target']['canonicalName'] == species,
            'lineage drift')
    require(quality.sha256_bytes(raw) == digest and digest not in digests, 'unreviewed bytes or duplicate')
    image = quality.decode(raw)
    size = ('width', 'height') if info['width'] <= 1280 else ('thumbwidth', 'thumbheight')
    require(image and image.size == tuple(info[k] for k in size), 'wrong image')
    phash = quality.phash(image)
    require(not quality.is_near_duplicate(phash, hashes, 8), 'near duplicate')
    data = quality.to_webp_bytes(image, 1280, 88)
    out = quality.sha256_bytes(data)
    require(out not in digests, 'duplicate derivative')
    return dict(page=pid, url=info['descriptionurl'], title=page['title'], rendition=url,
                revisionSHA1=info['sha1'], sha256=digest, phash=phash, webpSHA256=out,
                path=f'plates/{pid}.webp', creator=author, license=BY, changes=f'{image.width}px WebP',
                species=species, col=match['target']['key'], doi=match['doi'], stage=stage, view=view,
                trait=trait, circle=circle, width=image.width, height=image.height,
                crossPostFlag='Media from iNaturalist' in fields['Categories'].split('|'),
                independentObservation=False, identification='author'), data


def build(folder):
    media = read(config.ROOT / 'app/public/data/media.json')
    bench = benchmark_cases()
    hashes = [m['phash'] for m in media + bench]
    digests = {d for m in media for d in (m['integrity']['sha256_original'],
               m['files']['full_sha256'], m['files']['thumb_sha256'])}
    digests.update(d for m in bench for d in (m['sha256'], m['full'], m['thumb']))
    lineage = {m['name']: m for m in map(json.loads, (config.DATA / 'taxonomy/col-match.jsonl').read_bytes().splitlines())}
    result = []
    for path in sorted(folder.glob('*.jpg.json')):
        page, = read(path)['query']['pages'].values()
        record, data = project(page, path.with_suffix('').read_bytes(), lineage, hashes, digests)
        result.append((record, data))
        hashes.append(record['phash'])
        digests.update([record['sha256'], record['webpSHA256']])
    require(len(result) == len(REVIEW) and {r['page'] for r, _ in result} == set(REVIEW), 'incomplete cache')
    for record, data in result:
        target = config.ROOT / 'app/public' / record['path']
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(data)
    (config.DATA / 'morphology/plates.json').write_bytes(
        (json.dumps([r for r, _ in result], ensure_ascii=False, indent=2) + '\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    build(parser.parse_args().folder)
