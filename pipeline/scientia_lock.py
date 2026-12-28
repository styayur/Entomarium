"""Lock the opaque query order and source commitments before first scoring."""
import json
from hashlib import sha256
from . import harvest as h, scientia_sample
from .scientia_museum import ROOT, AUDIT, read


def lock(rows, name):
    raw = (json.dumps(rows, ensure_ascii=False,indent=2)+'\n').encode()
    file = ROOT/(name+'.json')
    digest = sha256(raw).hexdigest()
    seal = AUDIT/(name+'.sha256')
    if seal.exists() and seal.read_text().strip()!=digest:
        raise ValueError('Locked sample changed')
    file.write_bytes(raw)
    seal.write_text(digest+'\n')
    print(name,len(rows),digest)


def field():
    ids = [int(line.split()[1]) for line in (ROOT/'queue.log').read_text().splitlines() if ' review ' in line]
    additional = h.benchmark_cases(prospective=False)[len(h.historical_cases()):]
    rows = scientia_sample.select(ids,ROOT/'blind',additional=additional,prefix='W')['cases']
    rows.sort(key=lambda r:sha256(('scope/'+r['sha256']).encode()).digest())
    for i,r in enumerate(rows):
        r['split'] = ['development','calibration','test','test'][i%4]
        raw = (h.REVIEW/'assets/thumbs'/f"med_{r['photo']}.webp").read_bytes()
        if sha256(raw).hexdigest()!=r['thumb']:
            raise ValueError('Thumbnail changed')
        (ROOT/(r['case']+'.webp')).write_bytes(raw)
        p = read(h.REVIEW/f"candidate-{r['photo']}.json")['photo']
        r.update(stage=h.intake.STAGES.get(p['stage']),sex=h.intake.SEX.get(p['sex']))
    lock(rows,'field')


if __name__ == '__main__':
    field()
