"""Verify evaluation bytes in the sealed review cache. No labels in the pixel stream."""
import hashlib
import sys

from . import config, harvest, intake
from .visual_index import sample


def main():
    suite = harvest.read(config.DATA / 'review/scientia-sample.json')
    for row in suite['cases']:
        raw = (harvest.ROOT/'sha256'/row['sha256']).read_bytes()
        intake.require(hashlib.sha256(raw).hexdigest() == row['sha256'], 'source changed')
        media = harvest.read(harvest.REVIEW/f"candidate-{row['photo']}.json")['media']
        intake.require(media['files']['thumb_sha256'] == row['thumb'], 'changed evaluation thumbnail')
        intake.require(media['files']['full_sha256'] == row['full'] == hashlib.sha256(
            (harvest.REVIEW/media['files']['full_webp']).read_bytes()).hexdigest(), 'changed full view')
        # Same sample grid as indexing. The browser decode path is tested separately.
        sys.stdout.buffer.write(sample(media, harvest.REVIEW))


if __name__ == '__main__':
    main()
