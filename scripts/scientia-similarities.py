"""Convert verified local runs to non-image, blinded scores for offline replay."""
import hashlib
import json
import runpy
import sys
from pathlib import Path
import numpy as np

panel=runpy.run_path(str(Path(__file__).with_name('scientia-panel.py')))
audit,cache=panel['AUDIT'],panel['CACHE']
media,indices=panel['gallery']()
views=panel['read'](audit/'views.json')
metadata={}
for name in sys.argv[1:]:
    with np.load(cache/(name+'.npz'),allow_pickle=False) as file:
        vectors=file['values']
        ids=file['ids'].tolist()
        assert ids==[key for key,_,_ in panel['inputs']()]
        assert np.isfinite(vectors).all() and np.max(abs(np.linalg.norm(vectors,axis=2)-1))<.0001
        assert vectors.shape[:2]==(len(ids),2)
        ms=file['ms']
    def normalize(value):
        return value/np.linalg.norm(value)
    arm={}
    def add(key,v):
        arm[key]=normalize(v)
    for k,v in zip(ids[len(indices):],vectors[len(indices):],strict=True):
        if not k.startswith('M'):
            add(k,v[0])
            add(k+'-pooled',v.mean(axis=0))
    for k,poses in views.items():
        used=[vectors[ids.index(k+'-'+str(j))] for j,pose in enumerate(poses,1)
              if pose in ('dorsal','ventral','lateral','oblique')]
        if len(used)<2:
            continue
        add(k,used[0][0])
        add(k+'-pooled',used[0].mean(axis=0))
        add(k+'-multi',np.mean([v[0] for v in used],axis=0))
    if name=='dino':
        from PIL import Image
        run=panel['encoder'](name,cache.parent/'scientia-dino.onnx')
        windows=panel['read'](audit/'windows.json')['windows']
        crops={}
        for key,path,_ in panel['inputs']():
            if key not in windows:
                continue
            x,y,side=windows[key]
            with Image.open(path) as src:
                w,h=src.size
                r=side*w/2
                box=tuple(round(p) for p in (x*w-r,y*h-r,x*w+r,y*h+r))
                assert box[0]>=0 and box[1]>=0 and box[2]<=w and box[3]<=h
                crop=src.convert('RGB').crop(box)
                crops.setdefault(key.split('-')[0],[]).append(normalize(run(crop)))
        for k,parts in crops.items():
            add(k+'-crop',parts[0])
            add(k+'-cropMean',np.mean(parts,axis=0))
    matrix=np.stack(list(arm.values()))
    ref=vectors[:len(indices),0]
    if name=='dino':
        full=np.fromfile('app/public/semantic.bin',dtype='<f4').reshape(-1,384)
        assert np.allclose(full[indices],ref,atol=1e-5)
        ref=full
    scores=np.asarray(matrix@ref.T,dtype='<f4')
    raw=scores.tobytes()
    (audit/(name+'.bin')).write_bytes(raw)
    metadata[name]=dict(shape=list(scores.shape),sha256=hashlib.sha256(raw).hexdigest(),ids=list(arm),
        panel=indices,weights=panel['MODELS'][name],msP50P95=np.percentile(ms,[50,95]).tolist(),passes=len(ms))
(audit/'runs.json').write_text(json.dumps(metadata,indent=2)+'\n')
