"""Local image-only encoders for the pre-registered CPU panel. Never load unverified weights."""
import argparse
import hashlib
import json
from pathlib import Path
import time

import numpy as np
from PIL import Image, ImageOps

CACHE = Path('data/cache/scope')
AUDIT = Path('docs/audit/scientia/prospective')
PUBLIC = Path('app/public')
MODELS = {
 'bioclip': ('ViT-B-16','ce901ab3c6a913f9e9ef94ce6d27761069f4f01c','e380384f0c30d425d8c6c40f24471f9dd497fbdfa734a89c461a94aee95f0ef4'),
 'bioclip-2': ('ViT-L-14','2957b322090f9cb17ae72c71981c7218a28d81e0','b7b2bf6fbc95799e42630e394cf95803892ab447c1a8ab629dbc82fbeaf7dfef'),
 'bioclip-2.5-vith14': ('ViT-H-14','6e3d04e3d6522012c88181085c5ae666e14c45cd','ac2e37c2f89ef8e6b889176a9a3f418970ad9db15a218bd29e3321e95c46ae97'),
 'dino': ('Small','c2bb04a51fab207c420665f1946016107bffc701','3afdc8bc63b50558d6e5770f5b799bb82455c2311183a2de43803f343a29d917')
}


def read(p):
    return json.loads(p.read_bytes())


def locked(name):
    path = CACHE/(name+'.json')
    if not path.exists():
        path = AUDIT/(name+'.json')
    raw = path.read_bytes().replace(b'\r\n',b'\n')
    if hashlib.sha256(raw).hexdigest()!=(AUDIT/(name+'.sha256')).read_text().strip():
        raise ValueError('Changed sample')
    return json.loads(raw)


def gallery():
    media = {m['media_id']:m for m in read(PUBLIC/'data/media.json')}
    keys = read(Path('data/morphology/visual-index.json'))['keys']
    counts, panel = {}, []
    for i,k in enumerate(keys):
        m = media[k]
        found = counts.setdefault(m['order'],set())
        if len(found)<6 and m['species'] not in found:
            found.add(m['species'])
            panel.append(i)
    return [media[k] for k in keys], panel


def inputs():
    media,panel = gallery()
    for j in panel:
        m = media[j]
        yield m['media_id'],PUBLIC/m['files']['thumb_webp'],m['files']['thumb_sha256']
    for r in sorted(locked('field'),key=lambda x:x['case']):
        yield r['case'],CACHE/(r['case']+'.webp'),r['thumb']
    for r in locked('stress'):
        yield r['file'][:-5],CACHE/'negative'/r['file'],r['thumb']
    for r in locked('museum'):
        for j,v in enumerate(r['views'],1):
            yield r['case']+'-'+str(j),CACHE/(v['sha256']+'.webp'),v['thumb']


def encoder(name,path):
    kind,revision,sha = MODELS[name]
    with path.open('rb') as file:
        if hashlib.file_digest(file,'sha256').hexdigest()!=sha:
            raise ValueError('Unverified weights')
    if name=='dino':
        import onnxruntime as ort
        opts=ort.SessionOptions()
        opts.intra_op_num_threads,opts.inter_op_num_threads=4,1
        model=ort.InferenceSession(str(path),opts,providers=['CPUExecutionProvider'])
        def run(im):
            w,h=im.size
            im=im.resize((w*256//min(w,h),h*256//min(w,h)),Image.Resampling.BICUBIC)
            x,y=(im.width-224)//2,(im.height-224)//2
            rgb=np.asarray(im.crop((x,y,x+224,y+224)),dtype=np.float32)/255
            data=((rgb-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1).astype('f')
            return model.run(['last_hidden_state'],{'pixel_values':data[None]})[0][0,0]
        return run
    import open_clip
    import torch
    from safetensors.torch import load_file
    torch.set_num_threads(4)
    state=torch.load(path,map_location='cpu',weights_only=True) if name=='bioclip' else load_file(str(path))
    # For the larger official safetensors, avoid allocating a second copy.
    if name=='bioclip':
        model,_,transform=open_clip.create_model_and_transforms(kind,pretrained=None)
        model.load_state_dict(state,strict=True)
    else:
        with torch.device('meta'):
            model=open_clip.CLIP(**open_clip.get_model_config(kind))
        model.load_state_dict(state,strict=True,assign=True)
        transform=open_clip.image_transform(224,is_train=False)
    print('Verified and loaded',name,flush=True)
    model.eval()
    @torch.inference_mode()
    def run(im):
        return model.encode_image(transform(im).unsqueeze(0))[0].numpy()
    return run


def main(name,path):
    run=encoder(name,path)
    ids,values,ms=[],[],[]
    for key,file,digest in inputs():
        if hashlib.sha256(file.read_bytes()).hexdigest()!=digest:
            raise ValueError(key)
        im=Image.open(file).convert('RGB')
        side=max(im.size)
        views=[im,ImageOps.pad(im,(side,side),color=(128,128,128))]
        reference=key.startswith('med:') and name in ('bioclip-2','bioclip-2.5-vith14')
        for view in views[:1] if reference else views:
            start=time.perf_counter()
            v=run(view)
            ms.append((time.perf_counter()-start)*1000)
            if not np.isfinite(v).all() or np.linalg.norm(v)==0:
                raise ValueError('Invalid embedding')
            values.append(v/np.linalg.norm(v))
        if reference:
            values.append(values[-1])  # unused gallery slot, only centre crops enter panel
        ids.append(key)
        if len(ids)%20==0:
            print(name,len(ids),np.median(ms),flush=True)
    np.savez(CACHE/(name+'.npz'),ids=ids,values=np.array(values).reshape(len(ids),2,-1),ms=ms)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model',choices=MODELS)
    parser.add_argument('path',type=Path)
    args=parser.parse_args()
    main(args.model,args.path)
