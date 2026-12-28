"""Additional visual transfer study. Keep certification cases and transfer votes separate."""
from pathlib import Path
import argparse
import hashlib
import json
import runpy
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from pipeline import config, harvest, intake
from pipeline.scientia_sample import select
from pipeline.validation.quality import is_near_duplicate

REVIEW = config.DATA / 'review'
SPLIT = REVIEW/'scientia-transfer.json'
QUALITY = REVIEW/'scientia-transfer-quality.json'
CACHE = config.CACHE
VECTORS = REVIEW/'scientia-transfer.bin'


def lock(path, value):
    raw = (json.dumps(value,indent=2,ensure_ascii=False)+'\n').encode()
    if path.exists():
        intake.require(path.read_bytes().replace(b'\r\n',b'\n')==raw, 'Locked split changed')
    else:
        with path.open('xb') as out:
            out.write(raw)


def earlier():
    return [r for name in ('sample','replication') for r in harvest.read(
        REVIEW / ('scientia-'+name+'.json'))['cases']]


def seal(ledger):
    frame = [int(line.split()[1]) for line in ledger.read_text().splitlines() if ' review ' in line]
    cases = select(frame,CACHE/'scientia-transfer',additional=earlier(),prefix='T')
    intake.require(cases['cases'],'No eligible observations')
    cases['purpose'] = 'Exploratory transfer study. No photos redistributed. No credit as collection observations.'
    lock(SPLIT,cases)
    print('Masked',len(cases['cases']))


def check():
    for path,expected in ((SPLIT,'daad941da448d7d5a40ee5a3f15c5cb2e4c811a402a17c2f7407021ca3821e94'),
                          (QUALITY,'c62b29372023746e95e74f21864283f7f5230dd3c5f633145f1348a1bba71eed')):
        intake.require(hashlib.sha256(path.read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected,
                       'Sealed observations changed')
    prior = earlier()+harvest.historical_cases()
    media = harvest.read(ROOT/'app/public/data/media.json')
    plates = [row for name in ['plates','museum'] for row in harvest.read(config.DATA/'morphology'/(name+'.json'))]
    phashes = [r['phash'] for r in prior+media+plates]
    denied = {int(r['source_record_id']) for r in media}|{int(r['observation']) for r in prior}
    photos = {int(r['source_photo_id']) for r in media}|{int(r['photo']) for r in prior}
    q = harvest.read(config.DATA/'intake/quarantine.json')
    photos.update(r['photo'] for r in q['excluded']+q['withdrawn'])
    digests = {r[k] for r in prior for k in ['sha256','thumb','full']}
    digests.update(r['integrity']['sha256_original'] for r in media)
    digests.update(r['files'][k+'_sha256'] for r in media for k in ['full','thumb'])
    digests.update(r[k] for r in plates for k in ['sha256','webpSHA256'])
    cases = harvest.read(SPLIT)['cases']
    for i,row in enumerate(cases,1):
        hashes = {row[k] for k in ['sha256','thumb','full']}
        intake.require(row['case']==f'T{i:03}' and row['observation'] not in denied and row['photo'] not in photos
                       and {row['license'],row['recordLicense']}<={'cc0','cc-by'} and row['credit']
                       and not digests.intersection(hashes) and not is_near_duplicate(row['phash'],phashes,8),
                       'Overlap or incomplete metadata')
        denied.add(row['observation'])
        photos.add(row['photo'])
        phashes.append(row['phash'])
        digests.update(hashes)
    return cases


def run(extract):
    import numpy as np
    core = runpy.run_path(str(ROOT/'scripts/scientia-dino.py'))
    cases = check()
    flags = harvest.read(QUALITY)
    intake.require([r['case'] for r in cases]==[r['case'] for r in flags],'Missing quality assessments')
    gallery_ids = harvest.read(config.DATA/'morphology/visual-index.json')['keys']
    by_id = {r['media_id']:r for r in harvest.read(ROOT/'app/public/data/media.json')}
    media = [by_id[key] for key in gallery_ids]
    gallery_bytes=(ROOT/'app/public/semantic.bin').read_bytes()
    intake.require(hashlib.sha256(gallery_bytes).hexdigest()=='47b36c8b5b8c8905fac7b38fb1e1be9de4c205d38a620c0e43cae519a683f1c4','Stale gallery')
    gallery = np.frombuffer(gallery_bytes,dtype='<f4').reshape(-1,384)
    if extract:
        model = CACHE/'scientia-dino.onnx'
        intake.require(hashlib.sha256(model.read_bytes()).hexdigest()==core['SHA'],'Checkpoint changed')
        ort = core['ort']
        opts = ort.SessionOptions()
        opts.intra_op_num_threads,opts.inter_op_num_threads = 4,1
        session = ort.InferenceSession(str(model),opts,providers=['CPUExecutionProvider'])
        items = [(harvest.REVIEW/'assets/thumbs'/('med_'+str(r['photo'])+'.webp'),r['thumb']) for r in cases]
        v,_ = core['encode'](session,items,'transfer')
        with VECTORS.open('xb') as writer:
            writer.write(v.astype('<f4').tobytes())
    raw = VECTORS.read_bytes()
    intake.require(hashlib.sha256(raw).hexdigest()=='0bde2f2973b5012e612e96ab7ceac06d589aab6b71f6ce72938c32c4ad88a0b9',
                   'Transfer vector drift')
    v = np.frombuffer(raw,dtype='<f4').reshape(len(cases),384)
    intake.require(np.allclose(np.linalg.norm(v,axis=1),1),'Invalid descriptor')
    scores = v @ gallery.T
    truth = [dict(source_record_id=r['observation'],**r['expected']) for r in cases]
    single = [i for i,r in enumerate(flags) if r['quality']=='single']
    result = dict(exploratory=True,pretrainingOverlap='unknown',n=len(cases),vectorSHA256=hashlib.sha256(raw).hexdigest(),
                  orders=len({r['order'] for r in truth}),gallerySpecies=sum(r['species'] in {m['species'] for m in media} for r in truth))
    for name,indices in [('all',list(range(len(cases)))),('single',single)]:
        result[name] = core['assess'](media,[truth[i] for i in indices],scores[indices],'transfer')
    lock(ROOT/'docs/audit/scientia/transfer.json',result)
    print(json.dumps(result))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--seal',type=Path)
    modes.add_argument('--extract',action='store_true')
    modes.add_argument('--check',action='store_true')
    args=parser.parse_args()
    if args.seal:
        seal(args.seal)
    elif args.check:
        print(len(check()),'disjoint')
    else:
        run(args.extract)
