"""Reproduce a local review candidate from the three named CC BY 4.0 Zenodo tables."""
import calendar
import csv
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT/'data/cache/odontraits'
SOURCE = 'https://doi.org/10.5281/zenodo.17248816'
FILES = {'ecological':'12bda982e04225b1c48177bc9af3ceca', 'imago':'5499a38d28d9caa7792c6f9bd6de34cb',
         'larvae_exuvia':'aa0abc8dda1ec1eaeaf29f0ee39a738a'}
HABITATS = {'eutrophic':('富营养水体','nutrient-rich waters'),
            'oligotrophic':('贫营养水体','nutrient-poor waters'),
            'temporary waters':('临时性水体','temporary waters'),
            'southern streams and rivers':('地中海地区的溪流与河流','Mediterranean streams and rivers'),
            'streams and rivers':('溪流与河流','streams and rivers'),
            'generalist':('多种静水与流水环境','a variety of standing and flowing waters')}
EGGS = {'endophytic':('把卵产入基质内部，通常为植物组织','inserts eggs into a substrate, usually plant tissue'),
        'exophytic':('将卵落在水面或飞行时放卵','drops eggs onto water or releases them in flight'),
        'sediment':('把卵产入溪流底部沉积物','places eggs in streambed sediment')}


def table(name):
    path = FOLDER/(name+'.csv')
    if hashlib.md5(path.read_bytes(),usedforsecurity=False).hexdigest()!=FILES[name]:
        raise ValueError('Zenodo file mismatch '+name)
    with path.open(encoding='utf8',newline='') as src:
        rows = list(csv.DictReader(src))
    data = {r['species_name']:r for r in rows}
    if len(data)!=len(rows):
        raise ValueError('Ambiguous scientific name')
    return data


def bilingual(zh,en):
    return {'zh-CN':zh,'en':en}


def span(row,field):
    a,b = (row[field+'_'+k] for k in ('min','max'))
    if 'NA' in (a,b):
        return None
    if not 0<float(a)<=float(b):
        raise ValueError('Invalid measurement')
    return [float(a),float(b)]


def build():
    tree=json.loads((ROOT/'app/public/data/taxonomy.json').read_bytes())
    names={r['name']:r['id'] for r in tree['nodes'] if r['rank']=='species' and r['status']=='aligned'}
    ecology,adult,skins=map(table,FILES)
    rows=[]
    for name,r in ecology.items():
        if name not in names:
            continue
        a,b = (r[k+'_main_flight_period'] for k in ('start','end'))
        start,end = map(list(calendar.month_name).index,(a,b))
        zh,en=HABITATS[r['habitat']]
        egg,method=EGGS[r['oviposition_mode']]
        rows.append(dict(name=name,taxon=names[name],adult_mm=span(adult[name],'body_size'),
            exuvia_mm=span(skins[name],'exuvia_length'),habitat=r['habitat'],flight=[start,end],
            oviposition=r['oviposition_mode'],facts={
            'habitat':bilingual(f'欧洲资料中的偏好生境为{zh}。',f'The European account associates this species with {en}.'),
            'seasonality':bilingual(f'欧洲的主要飞行期为{start}月，不含极早或极晚记录。' if start==end else f'欧洲的主要飞行期为{start}月至{end}月，不含极早或极晚记录。',
                f'In Europe, the main flight month is {a}, excluding outliers.' if start==end else f'The main European flight season runs from {a} to {b}, excluding unusually early or late records.'),
            'oviposition':bilingual(f'欧洲记录的产卵方式为{egg}。',f'In the European dataset the female {method}.')}))
    return dict(source=SOURCE,title='OdonTraits Europe',license='https://creativecommons.org/licenses/by/4.0/',
        authors=['Greet De Knijf','Jason Bried','Thore Engel','Martin Jeanmougin','Colin Fontaine','Reto Schmucki','Lisa Nicvert'],
        original_md5=FILES,changes='Exact-name subset, selected measurements, bilingual summaries and local identifiers.',
        scope='European reference intervals. Exuvia total includes caudal lamellae in Zygoptera. No life-history linkage.',
        rows=rows)


if __name__=='__main__':
    result=build()
    (FOLDER/'candidate.json').write_bytes((json.dumps(result,indent=2,ensure_ascii=False)+'\n').encode())
    print(len(result['rows']))
