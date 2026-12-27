"""RC evidence checks. Run after the independent scientific recount and before deployment."""
from hashlib import sha256
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
AUDIT=ROOT/'docs/audit/naturalis'


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def require(ok,label):
    if not ok:
        raise ValueError('Naturalis release evidence: '+label)


def indexed(rows):
    result={x['photo']:x for x in rows}
    require(len(result)==len(rows),'duplicate evidence')
    return result


def check():
    manifest=ROOT/'app/public/data/manifest.json'
    sha=digest(manifest)
    doc=read(AUDIT/'rc-review.json')
    require(doc['version']==read(manifest)['version']=='0.15.0' and doc['manifest']==sha,'wrong RC')
    require(doc['humanExpertRequired'] is False and doc['humanCertification'] is False
            and doc['independentAI'] and not doc['openBlockers'],'review scope')
    require(set(doc['gates'])=={'G1','G2','G3','G4','G5','G6','G7'} and
            doc['gates']['G7']=='post-merge' and all(doc['gates']['G'+str(i)]=='verified' for i in range(1,7)),
            'incomplete pre-merge evidence')
    files=doc['sha256']
    for f in ('independent-code.md','independent-code-retest.md','independent-science.md',
              'independent-science.json','independent-science.candidates.json','independent-science.hotspots.json',
              'independent-science.pollinators.json','benchmark-rc.json','benchmark-rc.zh-CN.md',
              'science-5.json','depth-current.json','depth-baseline.json','similarity-5.json',
              'visual-5.json','rescreen-5.json','queue-5.jsonl','acceptance-rc.json','browser-rc.json',
              'engineering-rc.json','adjudication.md'):
        require(f in files and digest(AUDIT/f)==files[f],f)
    counts=read(AUDIT/'science-5.json')
    require(counts['manifestSHA256']==sha and counts['releaseScaleMet'] and not counts['errors'],'science')
    previous=read(AUDIT/'depth-baseline.json')
    depth=read(AUDIT/'depth-current.json')
    require(depth['manifestSHA256']==sha and all(depth['indicators'][k]['count']>previous['indicators'][k]['count']
            for k in ('multipleObservations','multipleViews','multipleStages','habitat','ecology','markedSpecies')),
            'depth regression')
    initial=read(AUDIT/'independent-science.json')
    require(initial['coverage']['baseline']==870 and not initial['humanExpert'],'baseline review')
    review=indexed(read(AUDIT/'independent-science.candidates.json'))
    decisions=indexed(read(AUDIT/'visual-5.json'))
    require(len(decisions)==1990 and review.keys()==decisions.keys(),'review coverage')
    for pid,row in decisions.items():
        r=review[pid]
        require(row['full']==r['full'] and row['observation']==r['observation']
                and (row['decision']=='hold' and bool(row.get('reason')) or
                     row['decision']=='collection' and r.get('recommendation') not in ('hold','privacy','sex')),
                'unresolved conflict '+str(pid))
    sim=read(AUDIT/'similarity-5.json')
    size=counts['counts']['media']
    require(sim['media']==size and sim['pairs']==size*(size-1)//2 and sim['review']['duplicates']==0
            and sim['review']['resolved']==len(sim['flags']),'similarity review')
    result=read(AUDIT/'benchmark-rc.json')
    require(result['scored'] and result['manifest']==sha and not result['literature']['unverified']
            and result['split']['collisions']==result['split']['nearPairs']==0,'evaluation split')
    for key,expected in result['hashes'].items():
        require(sha256((ROOT/key).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected,key)
    for suite,n,c in [('v1',20,4),('v2',160,12)]:
        scores=result[suite]
        require(len(scores['cases'])==n and len(scores['controls'])==c and
                scores['controlRefusal']['hits']==c,'missing cases or unsafe controls')
    walk=read(AUDIT/'browser-rc.json')
    require(not walk['errors'] and len(walk['results'])>=13 and all(
            not r['axe']['violations'] and r['overflow']<=1 for r in walk['results']),'browser')
    require(not any(not r['reason'] for r in map(json.loads,(AUDIT/'queue-5.jsonl').read_bytes().splitlines())),
            'queue disposition')
    print('Verified scientific, assessment and RC review evidence for',sha)


if __name__=='__main__':
    check()
