"""Offline CPU feasibility study only. Fixed ONNX file, no model upload or model redistribution."""
from pathlib import Path
import argparse
import hashlib
import json
import time
import numpy as np
import onnxruntime as ort
from PIL import Image, __version__ as pil_version

SHA = '3afdc8bc63b50558d6e5770f5b799bb82455c2311183a2de43803f343a29d917'
REV = 'c2bb04a51fab207c420665f1946016107bffc701'
ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'data/cache'
PUBLIC = ROOT / 'app/public'


def read(path):
    return json.loads(path.read_bytes())


def pixels(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError('Image checksum')
    with Image.open(path) as image:
        w,h = image.size
        size = (w*256//min(w,h),h*256//min(w,h))
        im = image.convert('RGB').resize(size,Image.Resampling.BICUBIC)
        x,y = (im.width-224)//2,(im.height-224)//2
        raw = np.asarray(im.crop((x,y,x+224,y+224)),dtype=np.float32)/255
        return ((raw-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1).astype('f')


def encode(session, items, name):
    target = CACHE / ('scientia-dino-'+name+'.npz')
    run = (SHA,pil_version,ort.__version__,np.__version__,'bicubic-256-center224-rgb-v1','CPU-4-1')
    fingerprint = hashlib.sha256((''.join(run)+''.join(d for _,d in items)).encode()).hexdigest()
    if target.exists():
        with np.load(target,allow_pickle=False) as data:
            if str(data['inputs'])==fingerprint:
                return data['v'],data['ms']
    out,ms = [],[]
    for i,(path,d) in enumerate(items):
        t = time.perf_counter()
        value = session.run(['last_hidden_state'],{'pixel_values':pixels(path,d)[None]})[0][0,0]
        if value.shape!=(384,) or not np.isfinite(value).all() or np.linalg.norm(value)==0:
            raise ValueError('Embedding')
        out.append(value/np.linalg.norm(value))
        ms.append((time.perf_counter()-t)*1000)
        if (i+1)%300==0:
            print(i+1,round(float(np.median(ms)),2),'ms',flush=True)
    np.savez(target,v=out,inputs=fingerprint,ms=ms)
    return np.array(out),np.array(ms)


def assess(media, queries, matrix, group):
    ranks = ['order','family','genus','species']
    for m in media:
        m['genus'] = m['species'].split(' ')[0]
    n = len(queries)
    hits = {r:[0,0,0] for r in ranks}
    votes = {r:{k:dict(correct=0,wrong=0) for k in [1,3,5,10]} for r in ranks[:2]}
    for q,scores in zip(queries,matrix,strict=True):
        seen,ranking = set(),[]
        for j in np.argsort(-scores,kind='stable'):
            m = media[j]
            obs = m['source_record_id']
            if obs in seen or str(obs)==str(q['source_record_id']) or (
                    group=='unseenSpecies' and q['species']==m['species']):
                continue
            seen.add(obs)
            ranking.append((m,float(scores[j])))
            if len(ranking)>=128:
                break
        for rank in ranks:
            names = {}
            for m,score in ranking:
                if m[rank]:
                    names.setdefault(m[rank],score)
            if q[rank] in names:
                boundary = names[q[rank]]
                position = sum(s>=boundary for s in names.values())
                for i,k in enumerate([1,3,5]):
                    if position<=k and boundary>ranking[-1][1]:
                        hits[rank][i]+=1
            for k,c in votes.get(rank,{}).items():
                label = ranking[0][0][rank]
                if label and ranking[k-1][1]>ranking[k][1] and all(m[rank]==label for m,_ in ranking[:k]):
                    c['correct' if label==q[rank] else 'wrong']+=1
    return dict(n=n,top135=hits,unanimity=votes)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--independent',action='store_true')
    parser.add_argument('--ablation',action='store_true',help='Prepare locked pixel descriptors for the exploratory four-arm comparison')
    parser.add_argument('--export',action='store_true',help='Export the reference gallery only')
    args = parser.parse_args()
    path = CACHE/'scientia-dino.onnx'
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError('Unexpected checkpoint')
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    opts.inter_op_num_threads = 1
    t = time.perf_counter()
    session = ort.InferenceSession(str(path),opts,providers=['CPUExecutionProvider'])
    startup = (time.perf_counter()-t)*1000
    print([(n.name,n.shape) for n in session.get_outputs()],flush=True)
    by_id = {m['media_id']:m for m in read(PUBLIC/'data/media.json')}
    media = [by_id[x] for x in read(ROOT/'data/morphology/visual-index.json')['keys']]
    gallery,ms = encode(session,[(PUBLIC/m['files']['thumb_webp'],m['files']['thumb_sha256']) for m in media],'gallery')
    if args.export:
        target = PUBLIC/'semantic.bin'
        content = gallery.astype('<f4').tobytes()
        if target.exists():
            if content!=target.read_bytes():
                raise ValueError('Gallery differs from committed descriptors')
        else:
            with target.open('xb') as dest:
                dest.write(content)
    groups = {}
    for i,m in enumerate(media):
        groups.setdefault(m['taxon_id'],[]).append(i)
    selected = [g[0] for g in groups.values() if len({media[i]['source_record_id'] for i in g})>1]
    matrix = gallery[selected]@gallery.T
    result = dict(model='Xenova/dinov2-small',revision=REV,sha256=SHA,bytes=path.stat().st_size,
                  runtime=ort.__version__,pillow=pil_version,numpy=np.__version__,provider='CPU',threads=4,
                  msStartup=startup,msDecodeAndEmbedP50P95=np.percentile(ms,[50,95]).tolist(),
                  count=len(media),dimensions=384,scope='Exploratory only. Pretraining overlap cannot be excluded.')
    for group in ['unseenObservation','unseenSpecies']:
        result[group] = assess(media,[media[i] for i in selected],matrix,group)
    if args.independent:
        review = ROOT/'data/review'
        usable = {r['case'] for r in read(review/'scientia-blind.json') if r['quality']=='single'}
        rows = [r for r in read(review/'scientia-sample.json')['cases'] if r['case'] in usable]
        photos = []
        for row in rows:
            photo = review/'scientia-queries'/(row['case']+'.webp')
            photos.append((photo if photo.exists() else CACHE/'scientia-local'/photo.name,row['thumb']))
        v,_ = encode(session,photos,'queries')
        cases = [dict(source_record_id=r['observation'],**r['expected']) for r in rows]
        result['independentExploratory'] = assess(media,cases,v@gallery.T,'independent')
    if args.ablation:
        review = ROOT/'data/review'
        cases = read(review/'scientia-sample.json')['cases']
        items = []
        for r in cases:
            path = review/'scientia-queries'/(r['case']+'.webp')
            items.append((path if path.exists() else CACHE/'scientia-local'/path.name,r['thumb']))
        v,_ = encode(session,items,'all')
        (CACHE/'scientia-dino-exploratory.bin').write_bytes(v.astype('<f4').tobytes())
    (CACHE/'scientia-dino-results.json').write_bytes((json.dumps(result,indent=2)+'\n').encode())
    print('Complete')


if __name__=='__main__':
    main()
