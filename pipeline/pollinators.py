"""Restrict regional ecological facts to the selected columns of two archived datasets."""
from hashlib import sha256
import json
from . import config
from .intake import require, index
from .ecology import digest

EXPECTED='2a6360bc3b3d43917c3e255b9a7b71ff065683705bc87ad50a82e408ef4271eb'
BIOTOPES={'Grassland':('open','草地'),'Wetland':('water','湿地'),'Forest':('woodland','森林'),
          'Heath and scrub':('woody','荒原与灌丛'),'Urban':('urban','城市环境')}
MICRO={'trees':('woody','树木','trees'),'upward_climbing_lianas':('woody','攀缘藤本','climbing lianas'),
       'herb_layer':('herb','草本层','herb layer'),'dung':('dung','粪便','dung'),
       'submerged_sedimet':('water','水下沉积物','submerged sediment'),
       'nests_of_social_insects':('nests','社会性昆虫的巢','social insect nests')}


def text(zh,en):
    return {'zh-CN':zh,'en':en}


def facts(row):
    t=row['traits']
    if 'BuzzPollinator' in t:
        yield 'pollination','adult',[],text('可用胸肌振动采集花粉，属于振动采粉类型。',
            'Recorded as a buzz pollinator that can collect pollen by vibrating its thoracic muscles.')
    elif 'BiotopePreference' in t:
        code=t['BiotopePreference']
        habitat,zh=BIOTOPES[code]
        yield 'habitat','unspecified',[habitat],text(f'汇编列出的偏好生境为{zh}。',f'The listed biotope preference is {code.lower()}.')
        host=t['HostPlantType']
        zh={'Woody':'木本植物','Herbaceous':'草本植物','Grasses':'禾草'}[host]
        if row['name'] not in ('Brenthis ino','Lampides boeticus'):
            yield 'host','larva',[],text(f'汇编将寄主归入{zh}类。未指定植物种，不代表全部寄主。',
                f'The reported host-plant category is “{host}”. This does not specify individual host species or exhaust the diet.')
        stage=t['OverwinteringStage']
        zh={'Egg':'卵','Caterpillar':'幼虫','Pupa':'蛹','Adult':'成虫'}[stage]
        if row['name'] not in ('Vanessa cardui','Lampides boeticus','Brenthis ino'):
            yield 'life_cycle',{'Caterpillar':'larva'}.get(stage,stage.lower()),[],text(
                f'欧洲汇编记录的越冬虫态为{zh}。不表示各地均能越冬。',
                f'The European compilation codes the {stage.lower()} stage for overwintering. Local survival varies.')
        code=t['Elevation']
        yield 'distribution','unspecified',[],text(f'文献的相对海拔分组代码为 {code}。原表未给阈值，不能据此推断分布上下限或本馆观察的海拔。',
            f'The source elevation code is “{code}”. No thresholds are supplied. This cannot establish range limits or an observation altitude.')
    else:
        sites=[MICRO[k.removeprefix('larval_microhabitat_')] for k in t if k.startswith('larval_microhabitat_')]
        yield 'habitat','larva',sorted({s[0] for s in sites}),text(
            '文献列出的幼虫微生境包括'+'、'.join(s[1] for s in sites)+'。',
            'Recorded larval microhabitats include '+', '.join(s[2] for s in sites)+'.')
        if t.get('larval_food_type')=='zoophagous':
            yield 'diet','larva',[],text('幼虫食性列为动物食性，未指定猎物。','Larvae are classified as zoophagous. No prey species is specified.')
        elif t.get('larval_food_type')=='saprophagous':
            yield 'diet','larva',[],text('幼虫食性列为腐食性。','Larvae are classified as saprophagous.')


def add_accounts(accounts,evidence,counts,tree,media):
    raw=(config.DATA/'morphology/pollinators.json').read_bytes()
    require(sha256(raw).hexdigest()==EXPECTED,'European trait selection changed')
    source=json.loads(raw)
    names={t['id']:t['name'] for t in tree['nodes'] if t['rank']=='species' and t['status']=='aligned'}
    images={}
    for m in media:
        images.setdefault(m['taxon_id'],m)
    accounts['habitats'].update(urban=text('城市环境','Urban areas'),dung=text('动物粪便','Dung'),
        herb=text('草本层','Herb layer'),nests=text('社会性昆虫巢','Social insect nests'))
    for key,number,credit,files in [('redlist_traits',23084371,'Maes et al. · European butterfly traits · CC0','tblTrait.csv'),
            ('safeguard',8300431,'Miličić et al. · European pollinators · CC BY 4.0',
             'syrphid_traits_20240326.txt, bee_trait_20240922.csv, ListOfTraits.csv')]:
        accounts['sources'][key]=dict(url=f'https://doi.org/10.5281/zenodo.{number}',section=files,
            title=credit,checked_at='2026-12-27T18:06:54Z',access=['open_dataset'],
            evidence_urls=[f'https://zenodo.org/records/{number}'])
    for tid,r in index(source['rows'],'taxon').items():
        require(tid in images and names.get(tid)==r['name'],'Regional trait taxon mismatch')
        for topic,stage,habitats,summary in facts(r):
            id_=f'eco:{tid}:{topic}:eu_traits'
            require(id_ not in evidence and set(habitats)<=accounts['habitats'].keys(),'Unbound regional account')
            item=dict(id=id_,topic=topic,stage=stage,rank='species',taxon_id=tid,order=images[tid]['order'],
                scientific_name=r['name'],habitats=habitats,summary=summary,media_id=images[tid]['media_id'],
                sources=['redlist_traits' if r['file']=='tblTrait.csv' else 'safeguard'],
                region=text('欧洲','Europe'),limit=text('汇编的种级类别。各地可能有差异，照片不能证明这些行为或生境。',
                'Species category in a regional compilation. Populations may differ. The photograph does not establish behaviour or habitat.'))
            accounts['facts'].append(item)
            evidence[id_]=dict(status='cross_checked',confidence='source_report',digest=digest(item),
                anchor=r['file']+' · '+r['name']+' · '+', '.join(r['traits']))
    counts.update(ecology_species=len({f['taxon_id'] for f in accounts['facts']}),
        ecology_facts=len(accounts['facts']),ecology_sources=counts['ecology_sources']+2,habitats=len(accounts['habitats']))
