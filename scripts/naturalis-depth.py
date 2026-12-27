"""Same denominator for the frozen development baseline and its successors."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
BASE='611cb7225c2191f6374b2daaad7caa995b7eb66a'
OUT=ROOT/'docs/audit/naturalis'


def measure(rev):
    def raw(file):
        if rev is None:
            return (ROOT/file).read_bytes()
        return subprocess.check_output(['git','show',rev+':'+file],cwd=ROOT)
    def read(table):
        return json.loads(raw('app/public/data/'+table+'.json'))

    manifest=raw('app/public/data/manifest.json')
    tree=read('taxonomy')
    nodes={r['id']:r for r in tree['nodes']}
    media=read('media')
    photos={m['media_id']:m for m in media}
    marks=read('atlas')['hotspots']
    facts=read('ecology')['facts']
    species={m['taxon_id'] for m in media if m['species']}
    views=tree.get('imageObservations',{})
    poses={k:r['view'] for k,r in views.items()}
    if rev!='v0.9.0':
        for v in json.loads(raw('data/review/viewpoints.json')):
            angle=v['label']['en'].split(' · ')[0].lower()
            if angle in ('dorsal','ventral','lateral','frontal','oblique'):
                poses.setdefault(v['media_id'],angle)
    records=defaultdict(set)
    angles=defaultdict(set)
    stages=defaultdict(set)
    counts=defaultdict(Counter)
    usable=0
    for mid,m in photos.items():
        if poses.get(mid)=='trace':
            continue
        usable+=1
        k=m['taxon_id']
        if not m['species']:
            continue
        records[k].add(m['source_record_id'])
        if poses.get(mid) in ('dorsal','ventral','lateral','frontal','oblique'):
            angles[k].add(poses[mid])
        if m['life_stage'] and m['annotation_source'] and m['observation_license'] in ('cc-by','cc0'):
            stages[k].add(m['life_stage'])
        while k and nodes[k]['rank']!='class':
            counts[k][m['taxon_id']]+=1
            k=nodes[k]['parent']
    details={k:dict(name=nodes[k]['name'],rank=nodes[k]['rank'],species=len(tally),
                    images=sum(tally.values()),multiple=sum(len(records[tid])>=2 for tid in tally))
             for k,tally in sorted(counts.items()) if nodes[k]['rank'] in ('order','family','genus')}
    pairs=read('morphology')['pairs']
    covered={(p[side]['rank'],p[side]['name']) for p in pairs for side in ('left','right')}
    marked={photos[r['media_id']]['taxon_id'] for r in marks if r['verification']=='visual-checked'
            and photos[r['media_id']]['files']['full_sha256']==r['full_sha256']}
    within_scope=set()
    for tid in species:
        k=tid
        while k:
            if (nodes[k]['rank'],nodes[k]['name']) in covered:
                within_scope.add(tid)
            k=nodes[k]['parent']
    diagnostic={x['group'] for x in json.loads(raw('data/morphology/pair-evidence.json'))
                if all(x[side]['image_sha256']==photos[x[side]['media_id']]['files']['full_sha256']
                       for side in ('left','right'))}
    multi={k for k,v in stages.items() if len(v)>1}
    indicators=dict(multipleObservations=sum(len(v)>1 for v in records.values()),
        multipleViews=sum(len(v)>1 for v in angles.values()),reviewedViews=len(angles),
        markedSpecies=len(species & marked),habitat=len({f['taxon_id'] for f in facts if f['habitats']}),
        ecology=len({f['taxon_id'] for f in facts}),multipleStages=len(multi),
        continent=len({r['taxon_id'] for r in read('geography')['observations'] if r['continent']} & species))
    return dict(revision=rev or 'working',manifestSHA256=sha256(manifest).hexdigest(),
        species=len(species),visibleImages=usable,storedImages=len(media),
        acceptedWithVisibleImages=len({nodes[k]['authority'] for k in records if nodes[k]['status']=='aligned'}),
        observations=len({m['source_record_id'] for m in media}),licenses=Counter(m['license']['code'] for m in media),
        stagesAligned=sum(nodes[k]['status']=='aligned' for k in multi),
        contrasts=len(diagnostic),contrastTaxa=len({(p[s]['rank'],p[s]['name']) for p in pairs if p['id'] in diagnostic
                         for s in ('left','right')}),lookalikesWithoutMarks=len(within_scope-marked),
        indicators={k:dict(count=v,percent=round(100*v/len(species),2),missing=len(species)-v) for k,v in indicators.items()},
        taxa=details)


if __name__=='__main__':
    for rev,name in [('v0.9.0','stable'),(BASE,'baseline'),(None,'current')]:
        result=measure(rev)
        (OUT/f'depth-{name}.json').write_bytes((json.dumps(result,ensure_ascii=False,indent=2)+'\n').encode())
        print(name,result['indicators'],result['contrasts'],flush=True)
