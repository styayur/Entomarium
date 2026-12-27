"""Verify an extracted public data release using only the Python standard library."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from pipeline.exchange import verify_exchange


def verify(root):
    path=root if (root/"api").is_dir() else root/"app/public"
    if root==path:
        listed=(root/'SHA256SUMS.txt').read_text(encoding='utf8').splitlines()
        inventory=sorted(f"{sha256(p.read_bytes()).hexdigest()}  {p.relative_to(root).as_posix()}"
            for p in root.rglob('*') if p.is_file() and p!=root/'SHA256SUMS.txt' and '__pycache__' not in p.parts)
        if sorted(listed)!=inventory:
            raise ValueError('Missing, changed or unlisted release resource')
    sources=root if path==root else root/'data'
    tax=sources/'taxonomy'
    for name,expected in json.loads((tax/'col-source.json').read_bytes())['sha256'].items():
        if name!=Path(name).name or sha256((tax/name).read_bytes()).hexdigest()!=expected:
            raise ValueError('Taxonomic evidence mismatch')
    matrix=json.loads((sources/'morphology/character-matrix.json').read_bytes())
    claims={r['id']:r for r in json.loads((path/'data/morphology.json').read_bytes())['claims']}
    if not matrix['version'] or not matrix['adult'] or not matrix['immature']:
        raise ValueError('Empty or unversioned character matrix')
    for order,state,suffix,*status in matrix['adult']+matrix['immature']:
        axis,value=state.split(':')
        claim=claims[f'claim.order.{order.lower()}.{suffix}']
        if (claim['order']!=order or claim['status']!='source_checked' or not claim['sources']
                or value not in matrix['characters'][axis]['values'] or status not in ([],['variable'])):
            raise ValueError('Missing character evidence '+state)
    observations=json.loads((sources/'review/observations.json').read_bytes())
    counts=verify_exchange(path)
    media=json.loads((path/"data/media.json").read_bytes())
    manifest=json.loads((path/"data/manifest.json").read_bytes())
    credits=json.loads((root/"ATTRIBUTIONS.json").read_bytes())
    rows={x["media_id"]:x for x in credits["images"]}
    by_id={m['media_id']:m for m in media}
    for hold in json.loads((sources/'review/stage-holds.json').read_bytes()):
        image=by_id[hold['media']]
        if (rows[hold['media']]['full_sha256']!=hold['full'] or rows[hold['media']]['source_page_url']!=hold['source']
                or image['life_stage'] is not None or image['adult_key']):
            raise ValueError('Stale stage hold')
    for obs in observations:
        if rows['med:'+str(obs['photo'])]['full_sha256']!=obs['full']:
            raise ValueError('Stale visual evidence')
    if len(media)!=len(rows) or len(rows)!=len(credits["images"]) or manifest["version"]!=credits["version"]:
        raise ValueError("attribution inventory mismatch")
    for m in media:
        row=rows[m["media_id"]]
        if (row["license_code"]!=m["license"]["code"] or row["credit_text"]!=m["attribution"]["credit_text"]
                or row["download_url"]!=m["source_download_url"] or row["sha256_download"]!=m["integrity"]["sha256_original"]
                or row["creator"]!=m["attribution"]["creator"] or row["original_url"]!=m["source_original_url"]
                or row["full_sha256"]!=m["files"]["full_sha256"] or row["thumb_sha256"]!=m["files"]["thumb_sha256"]
                or row["license_url"]!=m["license"]["url"] or row["source_page_url"]!=m["source_page_url"]):
            raise ValueError("credit mismatch "+m["media_id"])
    print(manifest["version"],len(media),"media credits,",counts["nodes"],"nodes,",counts["edges"],"edges")
    print("Graph, CSV, JSONL, credits and data checksums agree.")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root",type=Path,nargs="?",default=ROOT)
    args=parser.parse_args()
    verify(args.root.resolve())
