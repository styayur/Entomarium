"""Independent offline recount. No pipeline imports, no reliance on manifest totals.

--release additionally enforces Naturalis minimums. Passing this component alone
does not imply scientific review, identification validation or deployment.
"""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT/'app/public'
D = PUB/'data'
TARGETS = {'species':1000,'media':3000,'traits':350}
RIGHTS = {'cc0':'https://creativecommons.org/publicdomain/zero/1.0/',
          'cc-by':'https://creativecommons.org/licenses/by/4.0/'}


def read(path):
    return json.loads(path.read_bytes())


def index(items,key):
    result = {r[key]:r for r in items}
    if len(result)!=len(items):
        raise ValueError('Duplicate '+key)
    return result


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def audit():
    media = index(read(D/'media.json'),'media_id')
    nodes = index(read(D/'taxonomy.json')['nodes'],'id')
    records = index(read(ROOT/'ATTRIBUTIONS.json')['images'],'media_id')
    evidence = index([json.loads(line) for line in (ROOT/'data/intake/photos.jsonl').read_bytes().splitlines()], 'photo')
    atlas = read(D/'atlas.json')
    traits = index(atlas['traits'],'id')
    locations = index(read(D/'geography.json')['observations'],'observation')
    holdouts = read(ROOT/'data/review/identification-v1.json')
    extension = ROOT/'data/review/identification-v2.json'
    errors = []
    def check(ok, message):
        if not ok:
            errors.append(message)
    check(digest(ROOT/'data/review/identification-v1.json') ==
          'e1eb4f8a32ad0db1e2393b84a9e432534889f95c5cfafdd52698206491c8aa8a', 'benchmark drift')
    check(digest(extension)=='136f815a037e6575eb4f20f3ba2a83203c362fceaa3250694b84e3a607fc9e3f',
          'expanded benchmark drift')
    holdouts['cases'].extend(read(extension)['cases'])
    check(media.keys()==records.keys(), 'credit coverage')
    check(len({t['name']['en'].casefold() for t in traits.values()})==len(traits), 'duplicate term')
    for key,t in traits.items():
        check(t['definition']['en'] and t['definition']['zh-CN'] and t['verification']=='source-checked'
              and t['sources'] and all(atlas['sources'][s]['url'].startswith('https://') for s in t['sources']),
              'term '+key)
        if 'ontology' in t:
            code = t['ontology']['id']
            check(key==code.lower().replace(':','.') and t['ontology']['license']==RIGHTS['cc-by']
                  and atlas['sources'][t['sources'][0]]['url']=='https://purl.obolibrary.org/obo/'+code.replace(':','_'),
                  'ontology '+key)
    seen = set()
    observations = set()
    species = defaultdict(list)
    orders = defaultdict(list)
    licenses = Counter()
    confidence = Counter()
    views = {}
    for v in read(ROOT/'data/review/viewpoints.json'):
        check(v['full_sha256']==media[v['media_id']]['files']['full_sha256'],'view drift')
        views[v['media_id']]=v['label']['en']
    for key,m in media.items():
        pid, oid = int(m['source_photo_id']),int(m['source_record_id'])
        r, p = records[key],evidence[pid]
        code = m['license']['code']
        check(code in RIGHTS and m['license']['url']==RIGHTS[code]==r['license_url'] and
              p['license']==r['license_code']==code and p['observation']==oid and
              str(oid)==r['source_record_id'] and str(pid)==r['photo_id'] and key==f'med:{pid}'
              and m['source_page_url']==r['source_page_url']==f'https://www.inaturalist.org/observations/{oid}'
              and m['attribution']['creator']==r['creator'] and r['creator'].strip() and
              r['credit_text']==m['attribution']['credit_text'] and p['observer']==r['observer'], 'credit '+key)
        original = m['integrity']['sha256_original']
        check(original not in seen and original==r['sha256_download']==p['sha256_large']
              and re.fullmatch('[0-9a-f]{64}',original), 'duplicate or changed source '+key)
        seen.add(original)
        for role,folder in [('full','full'),('thumb','thumbs')]:
            path=f'assets/{folder}/med_{pid}.webp'
            h=digest(PUB/path)
            check(h not in seen and h==r[role+'_sha256']==m['files'][role+'_sha256']
                  and path==m['files'][role+'_webp'], 'duplicate or changed derivative '+key)
            seen.add(h)
        observations.add(oid)
        orders[m['order']].append(m)
        licenses[code]+=1
        confidence[m['identification_confidence']]+=1
        if m['species']:
            node = nodes[m['taxon_id']]
            check(node['rank']=='species' and m['species']==node['name']==p['name'] and p['rank']=='species'
                  and not p['disagreements'] and m['identification_confidence']=='research_grade'
                  and p['grade']=='research' and node['id']==f"inat:{p['taxon']}", 'identity '+key)
            lineage={}
            for rank in ('species','genus','family','order','class'):
                check(node['rank']==rank, 'hierarchy '+key)
                lineage[rank]=node['name']
                if rank!='class':
                    node=nodes[node['parent']]
            check(lineage['family']==m['family'] and lineage['order']==m['order']
                  and lineage['class']=='Insecta', 'lineage '+key)
            species[m['taxon_id']].append(m)
    reviewed = index(read(ROOT/'data/review/observations.json'),'photo')
    for hold in read(ROOT/'data/review/stage-holds.json'):
        photo=media[hold['media']]
        check(photo['life_stage'] is None and not photo['adult_key'] and photo['files']['full_sha256']==hold['full']
              and photo['source_page_url']==hold['source'], 'stage hold '+hold['media'])
    for retired in read(ROOT/'data/intake/quarantine.json')['withdrawn']:
        check(f"med:{retired['photo']}" not in media,'withdrawal '+str(retired['photo']))
    for pid,row in reviewed.items():
        key=f'med:{pid}'
        check(row['full']==media[key]['files']['full_sha256'],'stale visual assessment '+key)
        views[key]=row['view']
    frozen=index(holdouts['cases'],'observation')
    check(set(index(holdouts['cases'],'photo')).isdisjoint(evidence),'holdout photo leakage')
    check(observations.isdisjoint(frozen) and all(c['sha256'] not in seen and c['full'] not in seen
          for c in frozen.values()), 'holdout leakage')
    for oid,r in locations.items():
        check(oid in observations and set(r)=={'observation','source','taxon_id','license','checked','observer','continent','month'}
              and r['license'] in RIGHTS and r['continent'] in (None,97389,97391,97392,97393,97394,97395)
              and type(r['month']) is int and 1<=r['month']<=12, 'geography '+str(oid))
    blocked=read(ROOT/'data/ecology/geography-source.json')['blocked']
    check(set(locations)==observations-set(map(int,blocked)), 'privacy projection')
    for t in read(ROOT/'docs/audit/naturalis/rescreen.json')['changes']:
        p=evidence[t['photo']]
        check(all(p[k]==v[1] for k,v in t['fields'].items()) and p['checked']==t['checked'], 'annotation drift')
    check(len({nodes[k]['name'] for k in species})==len(species),'duplicate species name')
    authorities=[nodes[k]['authority'] for k in species if nodes[k]['status']=='aligned']
    check(len(set(authorities))==len(authorities),'duplicate accepted usage')
    crosswalk=index([json.loads(line) for line in (ROOT/'data/taxonomy/col-match.jsonl').read_bytes().splitlines()],'inat')
    synonyms=[r for group in read(ROOT/'data/taxonomy/col-synonyms.json').values() for r in group]
    check({r['canonical'] for r in synonyms}.isdisjoint(nodes[k]['name'] for k in species),
          'frozen synonym appears as species')
    check({'COL:'+r['key'] for r in synonyms}.isdisjoint(authorities),
          'frozen synonym appears as accepted usage')
    admissions=index(read(ROOT/'data/intake/naturalis.json'),'photo')
    ledger_paths=sorted((ROOT/'docs/audit/naturalis').glob('visual-*.json'))
    ledger_paths+=sorted((ROOT/'docs/audit/scientia').glob('review-*.json'))
    ledgers=index([r for path in ledger_paths for r in read(path)],'photo')
    check({pid for pid,row in ledgers.items() if row['decision']=='collection'}==admissions.keys(),
          'missing or extra admission decision')
    admitted_observations=set()
    historical={int(m['source_record_id']) for m in media.values() if int(m['source_photo_id']) not in admissions}
    for pid,receipt in admissions.items():
        photo=media['med:'+str(pid)]
        oid=int(photo['source_record_id'])
        check(oid not in admitted_observations and oid not in historical and receipt['observation']==oid
              and receipt['sha256']==photo['integrity']['sha256_original'] and not photo['adult_key'],
              'repeat or scope drift '+str(pid))
        admitted_observations.add(oid)
    for pid,row in ledgers.items():
        check(row['decision'] in ('collection','hold') and (row['decision']=='collection')==(pid in admissions)
              and (row['decision']=='hold' or row['observation'] not in frozen),'review isolation '+str(pid))
        if row['decision']=='collection':
            p=media['med:'+str(pid)]
            check(row['observation']==int(p['source_record_id']) and row['sha256']==p['integrity']['sha256_original']
                  and row['full']==p['files']['full_sha256'] and row['thumb']==p['files']['thumb_sha256']
                  and p['taxon_id']=='inat:'+str(row['taxon']),'decision changed '+str(pid))
    for key in species:
        node=nodes[key]
        if node['status']!='aligned':
            continue
        match=crosswalk[int(key.split(':')[1])]
        target=match['target']
        check(match['name']==node['name'] and target['rank']=='SPECIES' and target['status']=='ACCEPTED'
              and 'COL:'+target['key']==node['authority'] and target['name']==node['accepted'],
              'accepted usage '+key)
    stage_records={r['source_record_id']:r for items in species.values() for r in items
                   if r['life_stage'] and r['annotation_source'] and r['observation_license'] in RIGHTS
                   and views.get(r['media_id'])!='trace'}
    by_species=defaultdict(set)
    for row in stage_records.values():
        by_species[row['taxon_id']].add(row['life_stage'])
    return errors,media,nodes,species,orders,dict(
        counts=dict(species=len(species),media=len(media),traits=len(traits)),
        reviewDecisions=Counter(r['decision'] for r in ledgers.values()),
        independentAdmissions=len(admitted_observations),
        licenses=licenses,observations=len(observations),identification=confidence,
        alignedSpecies=len(set(authorities)),alignment=Counter(nodes[k]['status'] for k in species),
        alignedWithVisibleImages=len({nodes[k]['authority'] for k,items in species.items()
            if nodes[k]['status']=='aligned' and any(views.get(m['media_id'])!='trace' for m in items)}),
        stageRecords=dict(observations=len(stage_records),species=len(by_species),
            multipleStages=sum(len(s)>1 for s in by_species.values()),
            stages=Counter(m['life_stage'] for m in stage_records.values())),
        observationDepth=Counter(len({m['source_record_id'] for m in images}) for images in species.values()),
        speciesWithSynonyms=sum(bool(nodes[k]['synonyms']) for k in species),
        sexAnnotated=sum(bool(m['sex']) for m in media.values()),stageAnnotated=sum(bool(m['life_stage']) for m in media.values()),
        reviewedViews=len(views),traceOnly=sum(v=='trace' for v in views.values()),
        visibleSpeciesPhotos=sum(bool(m["species"]) and m["identification_confidence"]=="research_grade"
                                 and views.get(k)!="trace" for k,m in media.items()),
        diagnosticApprovals=sum(bool(m['adult_key']) for m in media.values()),
        hotspotMedia=len(set(h['media_id'] for h in atlas['hotspots'])),publishedLocations=len(locations),
        verifiedFileDigests=len(seen)-len(media),holdouts=len(frozen))


def coverage(media,nodes,species,orders):
    geography={r['taxon_id'] for r in read(D/'geography.json')['observations'] if r['continent']}
    ecodata=read(D/'ecology.json')
    facts=ecodata['facts']
    cycles=index(ecodata['ontogeny']['cycles'],'taxon_id')
    habitat={f['taxon_id'] for f in facts if f['habitats']}
    ecology={f['taxon_id'] for f in facts}
    marks={s['media_id'] for s in read(D/'atlas.json')['hotspots']}
    views={}
    for r in read(ROOT/'data/review/viewpoints.json'):
        angle=r['label']['en'].split(' · ')[0].lower()
        if angle in ('dorsal','ventral','lateral','frontal','oblique'):
            views.setdefault(r['media_id'],angle)
    views.update({'med:'+str(r['photo']):r['view'] for r in read(ROOT/'data/review/observations.json')})
    pairs={(p[k]['rank'],p[k]['name']) for p in read(D/'morphology.json')['pairs'] for k in ('left','right')}
    profiles=[]
    for tid, images in species.items():
        t=nodes[tid]
        genus=nodes[t['parent']]
        family=nodes[genus['parent']]
        order=images[0]['order']
        records={m['source_record_id'] for m in images if views.get(m['media_id'])!='trace'}
        stages={m['life_stage'] for m in images if m['life_stage'] and views.get(m['media_id'])!='trace'}
        viewpoints={views.get(m['media_id']) for m in images} & {'dorsal','lateral','ventral','frontal','oblique'}
        confusion=bool({('species',t['name']),('family',family['name']),('genus',genus['name']),('order',order)} & pairs)
        annotated=sum(m['media_id'] in marks for m in images)
        gaps=[]
        if len(records)<2:gaps.append('single_observation')
        if len(viewpoints)<2:gaps.append('single_view_label' if viewpoints else 'views_unreviewed')
        if not annotated:gaps.append('missing_confusion_evidence' if confusion else 'no_hotspot')
        if tid not in geography:gaps.append('no_public_continent')
        if tid not in habitat:gaps.append('no_habitat')
        if tid not in ecology:gaps.append('no_ecology')
        if t['status']!='aligned':gaps.append('check_name')
        cycle=cycles.get(tid)
        if cycle and set(cycle['stages'])-stages:gaps.append('documented_stage_missing')
        profiles.append(dict(taxon=tid,name=t['name'],order=order,images=len(images),observations=len(records),
            views=sorted(viewpoints),stages=sorted(stages),sex=sorted({m['sex'] for m in images if m['sex']}),
            missingAnnotations=sorted({'egg','adult','larva','pupa','nymph'}-stages),gaps=gaps,
            missingDocumentedStages=sorted(set(cycle['stages'])-stages) if cycle else None,
            cycleSource=cycle['id'] if cycle else None,
            priority=4*('missing_confusion_evidence' in gaps)+3*(len(records)<2)+2*(len(viewpoints)<2)
              +2*(not stages)+(tid not in ecology)+(tid not in geography)+3*('documented_stage_missing' in gaps)))
    summary={}
    for name,items in sorted(orders.items()):
        ids={r['taxon_id'] for r in items if r['species']}
        genera={nodes[k]['parent'] for k in ids}
        summary[name]=dict(images=len(items),species=len(ids),genera=len(genera),
                           families=len({nodes[k]['parent'] for k in genera}),
                           observations=len({r['source_record_id'] for r in items}))
    return dict(orders=summary,unmappedPairRanks=sorted(n for r,n in pairs if r not in {'species','genus','family','order'}),
        missingTaxa=[t['id'] for t in nodes.values() if t['count']==0],
        gapCounts=Counter(k for r in profiles for k in r['gaps']),
        scope='Missing stage labels are descriptive only. Absence and developmental applicability are not inferred.',
        priorities=sorted(profiles,key=lambda p:(-p['priority'],p['taxon'])))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--release',action='store_true')
    parser.add_argument('--coverage',type=Path)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    errors,media,nodes,species,orders,report=audit()
    report['errors']=errors
    report['targets']=TARGETS
    # Unresolved names remain in the descriptive inventory, never in the release numerator.
    report['eligibleCounts']={**report['counts'],'species':report['alignedWithVisibleImages'],
                              'media':report['visibleSpeciesPhotos']}
    report['shortfall']={k:max(0,n-report['eligibleCounts'][k]) for k,n in TARGETS.items()}
    report['releaseScaleMet']=not errors and not any(report['shortfall'].values())
    report['manifestSHA256']=digest(D/'manifest.json')
    if args.coverage:
        args.coverage.write_bytes((json.dumps(coverage(media,nodes,species,orders),indent=2)+'\n').encode())
    result=json.dumps(report,indent=2)
    if args.out:args.out.write_bytes((result+'\n').encode())
    print(result)
    raise SystemExit(1 if errors or (args.release and not report['releaseScaleMet']) else 0)

