"""Refresh isolated Catalogue of Life 2026-08-26 XR species synonym responses."""
from pathlib import Path
from time import sleep
import requests
import json
import re
from datetime import datetime, timezone

root = Path(__file__).resolve().parents[1] / 'data'
path = root/'cache/col-synonyms'
path.mkdir(parents=True, exist_ok=True)
session = requests.Session()
session.headers.update({'User-Agent':'Entomarium/0.3 (https://github.com/styayur/Entomarium)'})
for line in (root/'taxonomy/col-match.jsonl').read_text('utf8').splitlines():
    match = json.loads(line)
    if match['scope'] != 'name_and_lineage_match_only':
        continue
    key = match['target']['key']
    assert re.fullmatch(r'[a-zA-Z0-9]+',key)
    cache = path/(key+'.json')
    if cache.exists():
        continue
    url = f'https://api.checklistbank.org/dataset/316165/taxon/{key}/synonyms'
    for attempt in range(3):
        try:
            sleep(0.9)
            r = session.get(url, timeout=(8,25))
            if r.status_code == 404:
                print('not in release',key,flush=True)
                break
            r.raise_for_status()
            data = r.json()
            assert isinstance(data,dict)
            cache.write_text(json.dumps({'source': url, 'checked':datetime.now(timezone.utc).isoformat(),
                                         'record':data},ensure_ascii=False),encoding='utf8')
            break
        except (requests.RequestException,ValueError):
            print('retry',key,flush=True)
            sleep(30*(attempt+1))
