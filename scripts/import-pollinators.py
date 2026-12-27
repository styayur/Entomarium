"""Project only explicit, unambiguous European trait categories from local DOI tables."""
import csv
from collections import defaultdict
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'data/cache'
FILES={'tblTrait.csv':(23084371,'c09e72c9b61813b486436cce2752c6be'),
       'metadata_syrphid_trait_data.html':(8300431,'dad303c289cc876fbaddf54eae0f8ecc'),
       'syrphid_traits_20240326.txt':(8300431,'4e540d9f2821835066f8e2deaa8574f6'),
       'bee_trait_20240922.csv':(8300431,'ebff50f16f841882cca330fbb4aa4588'),
       'ListOfTraits.csv':(8300431,'518828f9bcee537a8d14d692df25901b')}


def records(name, delimiter=','):
    number,md5=FILES[name]
    file=CACHE/str(number)/name
    if hashlib.md5(file.read_bytes(),usedforsecurity=False).hexdigest()!=md5:
        raise ValueError('Source drift '+name)
    if name.endswith('.html'):
        return []
    with file.open(encoding='latin1' if name.startswith('bee_trait') else 'utf-8-sig',newline='') as f:
        return list(csv.DictReader(f,delimiter=delimiter))


def project():
    taxonomy=json.loads((ROOT/'app/public/data/taxonomy.json').read_bytes())
    taxa={t['name']:t['id'] for t in taxonomy['nodes'] if t['rank']=='species' and t['status']=='aligned'}
    out=[]
    butterflies=defaultdict(dict)
    for row in records('tblTrait.csv'):
        name=row['Speciesname']
        if name in taxa and row['Trait'] in {'BiotopePreference','OverwinteringStage','HostPlantType','Elevation'}:
            if row['Trait'] in butterflies[name]:
                raise ValueError('Multiple trait records for '+name)
            butterflies[name][row['Trait']]=row['TraitValue']
    for name,traits in butterflies.items():
        out.append(dict(taxon=taxa[name],name=name,file='tblTrait.csv',traits=traits))
    records('metadata_syrphid_trait_data.html')
    for row in records('syrphid_traits_20240326.txt','\t'):
        name=row['genus_species']
        if name not in taxa:
            continue
        traits={k:v for k,v in row.items() if k.startswith('larval_microhabitat_') and v=='yes'}
        if row['larval_food_type'] in ('zoophagous','saprophagous') and name!='Volucella inanis':
            traits['larval_food_type']=row['larval_food_type']
        out.append(dict(taxon=taxa[name],name=name,file='syrphid_traits_20240326.txt',traits=traits))
    records('ListOfTraits.csv')
    for row in records('bee_trait_20240922.csv',';'):
        name=row['Species']
        if name in taxa and row['BuzzPollinator_Validation']==row['BuzzPollinator']=='yes':
            out.append(dict(taxon=taxa[name],name=name,file='bee_trait_20240922.csv',traits={'BuzzPollinator':'yes'}))
    if len({r['taxon'] for r in out})!=len(out):
        raise ValueError('Ambiguous taxon')
    return dict(files={name:dict(doi=f'10.5281/zenodo.{n}',md5=digest) for name,(n,digest) in FILES.items()},
                scope='Selected categorical fields for European species accounts. No inference to individuals.',
                rows=sorted(out,key=lambda r:r['name']))


if __name__=='__main__':
    raw=(json.dumps(project(),ensure_ascii=False,indent=2)+'\n').encode()
    (ROOT/'data/morphology/pollinators.json').write_bytes(raw)
    print(hashlib.sha256(raw).hexdigest())
