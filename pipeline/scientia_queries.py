"""Verify evaluation bytes in the sealed review cache. No labels in the pixel stream."""
import hashlib
import json
import sys

from . import config, harvest, intake
from .visual_index import sample
from .validation import quality

REFERENCE_ONLY = {'S005':'fingertip detail', 'S057':'fingertip detail', 'S045':'printed third-party plate'}


def main():
    suite = harvest.read(config.DATA / 'review/scientia-sample.json')
    directory = config.DATA/'review/scientia-queries'
    export = '--export' in sys.argv
    credits = []
    if export:
        directory.mkdir(exist_ok=True)
    for row in suite['cases']:
        path = directory/(row['case']+'.webp')
        if path.is_file() and row['case'] not in REFERENCE_ONLY and not export:
            media = {'media_id':row['case'], 'files':{'thumb_webp':path.name, 'thumb_sha256':row['thumb']}}
            sys.stdout.buffer.write(sample(media, directory))
            continue
        if not export and row['case'] in REFERENCE_ONLY:
            local = config.CACHE/'scientia-local'/path.name
            if local.is_file():
                media = {'media_id':row['case'], 'files':{'thumb_webp':path.name,'thumb_sha256':row['thumb']}}
                sys.stdout.buffer.write(sample(media,local.parent))
                continue
        raw = (harvest.ROOT/'sha256'/row['sha256']).read_bytes()
        intake.require(hashlib.sha256(raw).hexdigest() == row['sha256'], 'source changed')
        if not export:
            im = quality.decode(raw)
            thumb = quality.to_webp_bytes(im,config.THUMB_LONG_SIDE,config.WEBP_THUMB_Q)
            intake.require(quality.sha256_bytes(thumb)==row['thumb'], 'thumbnail drift')
            local = config.CACHE/'scientia-local'/path.name
            local.parent.mkdir(exist_ok=True)
            local.write_bytes(thumb)
            media = {'media_id':row['case'], 'files':{'thumb_webp':path.name,'thumb_sha256':row['thumb']}}
            sys.stdout.buffer.write(sample(media,local.parent))
            continue
        media = harvest.read(harvest.REVIEW/f"candidate-{row['photo']}.json")['media']
        intake.require(media['files']['thumb_sha256'] == row['thumb'], 'changed evaluation thumbnail')
        intake.require(media['files']['full_sha256'] == row['full'] == hashlib.sha256(
            (harvest.REVIEW/media['files']['full_webp']).read_bytes()).hexdigest(), 'changed full view')
        # Same sample grid as indexing. The browser decode path is tested separately.
        pixels = sample(media, harvest.REVIEW)
        if export:
            if row['case'] in REFERENCE_ONLY:
                continue
            path.write_bytes((harvest.REVIEW/media['files']['thumb_webp']).read_bytes())
            intake.require(row['license']==media['license']['code'] and
                           row['credit']==media['attribution']['creator'], 'credit mismatch')
            credits.append(dict(file=path.name, sha256=row['thumb'], author=row['credit'],
                license=media['license']['url'], source=row['source'], rendition=row['image'],
                changes='Full frame resized and converted to WebP. Metadata removed. Evaluation only.'))
        else:
            sys.stdout.buffer.write(pixels)
    if export:
        (directory/'ATTRIBUTIONS.json').write_bytes((json.dumps(credits,ensure_ascii=False,indent=2)+'\n').encode())


if __name__ == '__main__':
    main()
