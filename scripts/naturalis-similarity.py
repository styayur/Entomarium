"""Run from repository root. Independent QA, no image outputs or metadata changes."""
from PIL import Image,ImageOps
from pathlib import Path
import json,hashlib,itertools,collections
def dhash(im):
    im=im.convert('L').resize((9,8),Image.Resampling.LANCZOS)
    return sum((im.getpixel((x,y))>im.getpixel((x+1,y)))<<(8*y+x) for y in range(8) for x in range(8))
root=Path("app/public")
items=json.loads((root/'data/media.json').read_bytes())
checks={}
for row in items:
    for label in ['full','thumb']:
        path=root/row['files'][label+'_webp']
        assert hashlib.sha256(path.read_bytes()).hexdigest()==row['files'][label+'_sha256']
        with Image.open(path) as im:
            im.load()
            if label=='full':
                assert min(im.size)>=360 and max(im.size)>=640
                checks[row['media_id']]=(int(row['phash'],16),dhash(im),dhash(ImageOps.mirror(im)),dhash(ImageOps.flip(im)),row['source_record_id'])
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
