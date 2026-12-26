"""Select explicit released species synonyms. Never infer from fuzzy matches."""
from collections import Counter
from pathlib import Path
import hashlib
import json

root=Path(__file__).resolve().parents[1]/"data"
out=root/"taxonomy"
# Prepare refreshes separately. A partial live response must never replace
# the last reviewed snapshot or its additional authority evidence.
staging=root/"cache"/"synonym-review"
staging.mkdir(exist_ok=True,parents=True)
def dump(name,obj):
    (staging/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf8",newline="\n")
matches=[json.loads(l) for l in (out/'col-match.jsonl').read_bytes().splitlines()]
active={hit['name'] for hit in matches}
eligible={hit['target']['key'] for hit in matches if hit['scope']=="name_and_lineage_match_only"}
manifest=json.loads((root/'cache/name-check/summary.json').read_bytes())
meta=dict(release=manifest['release'], doi=manifest['doi'], citation=manifest['registry']['citation'],
          license='https://creativecommons.org/licenses/by/4.0/', retrieved=manifest['end'],
          source='https://api.gbif.org/v2/species/match', dataset=manifest['registry']['key'],
          synonyms='https://api.checklistbank.org/dataset/316165/taxon/{key}/synonyms',
          changes='Selected names, parent usage keys and references. Crosswalk status assigned by Entomarium.',
          backbone='iNaturalist / Phasmida harmonised to Phasmatodea',history=[dict(id="inat:47198",source="Phasmida",display="Phasmatodea")])
rows=[]
dates=[]
for key in sorted(eligible):
    p=root/'cache/col-synonyms'/(key+'.json')
    if not p.exists():
        continue
    reply=json.loads(p.read_bytes())
    assert reply["source"]==meta["synonyms"].format(key=key)
    dates.append(reply['checked'])
    for family in ("homotypic","heterotypic"):
        for item in reply['record'].get(family,[]):
            name=item['name']
            if int(item['datasetKey'])!=316165 or item.get('status')!='synonym' or item.get("parentId")!=key:
                continue
            if name.get('rank')!='species' or name.get('code')!="zoological" or not name.get("parsed") or not name.get("authorship"):
                continue
            if name["scientificName"] in active or not item.get("label") or '<' in item['label']:
                continue
            rows.append(dict(parent=key,status='synonym',key=item["id"],kind=family,name=item['label'],canonical=name['scientificName']))
names=Counter(x["canonical"] for x in rows)
result={}
for x in rows:
    if names[x["canonical"]]==1:
        result.setdefault(x["parent"],[]).append(x)
meta.update(synonym_retrieved=max(dates),checked_keys=len(dates))
dump('col-synonyms.json',result)
source=json.loads((out/'col-source.json').read_bytes())
meta['sha256']={f:hashlib.sha256(((staging if f=='col-synonyms.json' else out)/f).read_bytes()).hexdigest() for f in source['sha256']}
dump('proposed-source.json',meta)
print(len(dates),'reviewed',len(result),'with aliases',sum(map(len,result.values())),'unique synonyms')
