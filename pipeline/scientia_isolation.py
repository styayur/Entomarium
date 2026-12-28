"""Read-only independent checks before scoring. No label fitting."""
import hashlib

from . import harvest as h
from .scientia_museum import AUDIT
from .validation import quality


def verify():
    def read(name):
        p=AUDIT/(name+'.json')
        raw=p.read_bytes().replace(b'\r\n',b'\n')
        if hashlib.sha256(raw).hexdigest()!=(AUDIT/(name+'.sha256')).read_text().strip():
            raise ValueError(name)
        return h.read(p)
    prior=h.benchmark_cases(prospective=False)
    media=h.read(h.config.ROOT/'app/public/data/media.json')
    quarantine=h.read(h.intake.ROOT/'quarantine.json')
    denied=prior+quarantine['excluded']+quarantine['withdrawn']
    plates=[p for name in ('museum','plates') for p in h.read(h.config.DATA/'morphology'/(name+'.json'))]
    photos={int(m['source_photo_id']) for m in media}|{p['photo'] for p in denied}
    observations={int(m['source_record_id']) for m in media}|{p.get('observation') for p in denied}
    hashes=[x['phash'] for x in prior+media+plates]
    digests={m['integrity']['sha256_original'] for m in media}
    digests.update(m['files'][k+'_sha256'] for m in media for k in ('thumb','full'))
    digests.update(x[k] for x in prior+plates for k in ('sha256','webpSHA256','thumb','full') if k in x)
    def image(x):
        raw={x[k] for k in ('sha256','sha','full','thumb') if k in x}
        h.intake.require(not raw.intersection(digests) and len(raw)>=2,'repeated bytes')
        digests.update(raw)
        h.intake.require(not quality.is_near_duplicate(x['phash'],hashes,8),'perceptual overlap')
    field,stress,museum=read('field'),read('stress'),read('museum')
    h.intake.require(len(field)==len(set(x['col'] for x in field)),'field split leak')
    h.intake.require(len(stress)==len(set(x['taxon'] for x in stress)),'stress repeats')
    for i,x in enumerate(field+stress):
        h.intake.require(x['license'] in ('cc0','cc-by'),'image rights')
        if i<len(field):
            h.intake.require(x['split']==['development','calibration','test','test'][i%4] and
                             x['recordLicense'] in ('cc0','cc-by') and x['credit'],'field')
        else:
            h.intake.require(x['grade']=='research' and x['iconic']=='Arachnida','negative')
        obs=int(x['source'].rsplit('/',1)[1])
        h.intake.require(x['photo'] not in photos and obs not in observations and obs==x.get('observation',obs),'identity')
        photos.add(x['photo'])
        observations.add(obs)
        image(x)
        hashes.append(x['phash'])
    catalogues={p.get('catalogNumber') for p in plates}
    used=h.read(AUDIT/'views.json')
    directory=AUDIT/'specimens'
    credits=h.read(directory/'credits.json')['images']
    selected=set()
    for r in museum:
        h.intake.require(r['catalogNumber'] not in catalogues and r['col'] and
                         len(used[r['case']])==len(r['views']) and 'publicdomain/zero/1.0' in r['recordLicense'],'specimen')
        catalogues.add(r['catalogNumber'])
        for i,v in enumerate(r['views']):
            h.intake.require(v['license']=='https://creativecommons.org/licenses/by/4.0/' and
                             v['original'].startswith('https://data.nhm.ac.uk/media/') and v['creator'],'NHM image')
            image(v)
            if used[r['case']][i] in ('dorsal','ventral','lateral','oblique'):
                name=f"{r['case']}-{i+1}.webp"
                selected.add(name)
                credit=credits[name]
                h.intake.require(credit['catalogue']==r['catalogNumber'] and
                                 all(credit[k]==v[k] for k in ('license','creator','original')) and
                                 hashlib.sha256((directory/name).read_bytes()).hexdigest()==v['thumb']==credit['sha256'],
                                 'specimen image or credit')
        hashes.extend(v['phash'] for v in r['views'])
    h.intake.require(selected==set(credits)=={p.name for p in directory.glob('*.webp')},'unexpected specimen')
    return dict(field=len(field),stress=len(stress),specimens=len(museum),museumFiles=sum(len(x['views']) for x in museum))


if __name__=='__main__':
    print(verify())
