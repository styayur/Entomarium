"""Sample verified collection thumbnails for the shared JS feature extractor."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

import imagecodecs
import numpy as np

from .config import ROOT
from .intake import require

PUBLIC = ROOT / 'app/public'


def sample(row, folder=PUBLIC):
    raw = (folder / row['files']['thumb_webp']).read_bytes()
    require(hashlib.sha256(raw).hexdigest() == row['files']['thumb_sha256'], row['media_id'])
    im = imagecodecs.webp_decode(raw)
    grid = (np.arange(64) + .5) / 64
    return im[(grid * im.shape[0]).astype(int)[:, None], (grid * im.shape[1]).astype(int), :3].tobytes()


def main():
    data = PUBLIC / 'data'
    meta = json.loads((data / 'taxonomy.json').read_bytes())
    aligned = {x['id'] for x in meta['nodes'] if x['rank'] == 'species' and x['status'] == 'aligned'}
    rows = [m for m in json.loads((data / 'media.json').read_bytes())
            if m['taxon_id'] in aligned and m['identification_confidence'] == 'research_grade'
            and meta['imageObservations'].get(m['media_id'], {}).get('view') != 'trace']
    with tempfile.TemporaryDirectory() as d, ThreadPoolExecutor(max_workers=4) as pool:
        ids, raw = Path(d) / 'ids.json', Path(d) / 'rgb'
        ids.write_bytes(json.dumps([r['media_id'] for r in rows]).encode())
        with raw.open('wb') as f:
            for i, pixels in enumerate(pool.map(sample, rows)):
                f.write(pixels)
                if i % 500 == 0:
                    print(i, '/', len(rows), flush=True)
        subprocess.run(['node', 'scripts/visual-index.mjs', raw, ids, PUBLIC / 'visual.bin'],
                       check=True, cwd=ROOT)


if __name__ == '__main__':
    main()
