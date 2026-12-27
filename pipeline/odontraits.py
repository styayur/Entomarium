"""Published European measurements and life-history records, distinct from photographs."""
import json
from hashlib import sha256
from . import config
from .intake import index, require
from .ecology import digest

SOURCE_SHA256 = '15ab9c5cecdfccccdd3c48b71033c94532e1458792ada24ea28a978b45f54bff'


def add_accounts(accounts, evidence, counts, tree, media):
    raw=(config.DATA/'morphology/odontraits.json').read_bytes()
    require(sha256(raw).hexdigest()==SOURCE_SHA256,'OdonTraits source changed')
    source=json.loads(raw)
    rows=index(source['rows'],'taxon')
    names={t['id']:t['name'] for t in tree['nodes'] if t['rank']=='species' and t['status']=='aligned'}
    photos={}
    for m in media:
        if m['order']=='Odonata':
            photos.setdefault(m['taxon_id'],m['media_id'])
    accounts['sources']['odontraits'] = dict(url=source['source'],section='ecological.csv, imago.csv, larvae_exuvia.csv',
        title=source['title']+' · De Knijf et al. · CC BY 4.0',checked_at='2026-12-27T17:33:00Z',
        access=['open_dataset'],evidence_urls=['https://zenodo.org/records/17248816'])
    for tid,row in rows.items():
        require(tid in photos and names.get(tid)==row['name'],'OdonTraits name or media mismatch')
        for topic,text in row['facts'].items():
            code=f'eco:{tid}:{topic}:europe'
            require(code not in evidence,'duplicate account')
            fact=dict(id=code,topic=topic,rank='species',taxon_id=tid,order='Odonata',scientific_name=row['name'],
                stage='unspecified' if topic=='habitat' else 'adult',sources=['odontraits'],summary=text,
                habitats=['water'] if topic=='habitat' else [],media_id=photos[tid],
                region={'zh-CN':'欧洲','en':'Europe'},
                limit={'zh-CN':'欧洲种级汇编。种群之间可能有差异，不能据此判断照片的时间、地点或行为。',
                       'en':'European species account. Populations vary. This does not date or locate a photo or establish behaviour.'})
            accounts['facts'].append(fact)
            evidence[code]=dict(status='cross_checked',confidence='source_report',digest=digest(fact),
                anchor=f"ecological.csv · {row['name']} · "+dict(habitat='habitat',seasonality='start/end_main_flight_period',
                oviposition='oviposition_mode')[topic])
    counts.update(ecology_species=len({f['taxon_id'] for f in accounts['facts']}),
                  ecology_facts=len(accounts['facts']),ecology_sources=counts['ecology_sources']+1)
