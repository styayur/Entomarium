"""Run from repository root. Independent QA, no image outputs or metadata changes."""
import imagecodecs, numpy as np, sys
from pathlib import Path
import json,hashlib,itertools,collections
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.validation.quality import resize, luminance
def dhash(im):
    g = resize(luminance(im), 9, 8)
    return sum(1 << int(i) for i in np.flatnonzero(g[:,:-1] > g[:,1:]))
root=Path("app/public")
items=json.loads((root/'data/media.json').read_bytes())
checks={}
for row in items:
    for label in ['full','thumb']:
        path=root/row['files'][label+'_webp']
        assert hashlib.sha256(path.read_bytes()).hexdigest()==row['files'][label+'_sha256']
        im = imagecodecs.webp_decode(path.read_bytes())
        if label=='full':
            assert min(im.shape[:2])>=360 and max(im.shape[:2])>=640
            checks[row['media_id']]=(int(row['phash'],16),dhash(im),dhash(im[:,::-1]),dhash(im[::-1]),row['source_record_id'])
        else:
            checks[row['media_id']]+= (dhash(im),)
dist=collections.Counter()
pairs=[]
for (a,p),(b,q) in itertools.combinations(checks.items(),2):
    ah=(p[0]^q[0]).bit_count()
    dh=min((p[1]^x).bit_count() for x in q[1:4])
    dist[(ah,dh)]+=1
    if ah<=8 or dh<=6:
        pairs.append(dict(a=a,b=b,averageHashDistance=ah,differenceHashMin=dh,sameObservation=p[4]==q[4]))
control=collections.Counter((p[1]^p[5]).bit_count() for p in checks.values())
print(json.dumps(dict(media=len(items),pairs=sum(dist.values()),derivativeHashesVerified=2*len(items),
    control='Same photo full vs thumbnail horizontal dHash distance',
    controlDistribution=dict(sorted(control.items())),controlAtSix=sum(v for k,v in control.items() if k<=6),
    screening='64 bit source average hash distance <= 8 or webp horizontal dHash distance <= 6 including reflected candidates. Requires visual review.',
    flags=sorted(pairs,key=lambda r:r['differenceHashMin'])),indent=2))
