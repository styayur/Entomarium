"""Project pinned OBO axioms, curated traits and observations into a small JSON-LD graph."""
import json
import re
from collections import Counter
from pathlib import Path

from . import claims, config, ontology
from .intake import require

OUTPUT = config.DATA / 'morphology' / 'knowledge.json'
BASE = 'https://styayur.github.io/Entomarium/'
OBO = 'http://purl.obolibrary.org/obo/'
RELATIONS = ('is-a', 'part-of', 'located-in', 'homologous-to', 'has-character',
             'has-state', 'applicable-to', 'observed-in', 'supported-by', 'depicts', 'source', 'about',
             'related-term', 'parent-taxon', 'subject', 'object')


def compile_graph(folder: Path):
    def read(name):
        return json.loads((config.ROOT / 'app/public/data' / (name + '.json')).read_bytes())

    matrix = json.loads((OUTPUT.parent / 'character-matrix.json').read_bytes())
    atlas, morphology = read('atlas'), read('morphology')
    media = {m['media_id']: m for m in read('media')}
    tax = read('taxonomy')
    views = tax['imageObservations']
    keys = json.loads((OUTPUT.parent / 'scientia-keys.json').read_bytes())
    nodes = {}

    def add(key, kind, **fields):
        require(key not in nodes, 'duplicate ' + key)
        nodes[key] = {'@id': key, '@type': kind, **fields}

    def edge(src, predicate, dst):
        require(predicate in RELATIONS and src in nodes and dst in nodes, (src, predicate, dst))
        targets = nodes[src].setdefault(predicate, [])
        if dst not in targets:
            targets.append(dst)

    def term(key):
        return OBO + key.replace(':', '_')

    terms = {}
    for spec in ontology.SOURCES.values():
        db, version, digest = spec
        source = 'ent:obo/' + db
        add(source, 'Evidence', label=db, version=version, sha256=digest,
            license='https://creativecommons.org/licenses/by/4.0/',
            url='https://github.com/insect-morphology/' + db.lower())
        concepts = ontology.parse(folder, spec)
        for code, (label, definition) in concepts.items():
            add(term(code), 'OntologyTerm', label=label, definition=definition, code=code)
            edge(term(code), 'supported-by', source)
        for stanza in (folder / (db.lower() + '.obo')).read_text(encoding='utf8').split('\n[Term]\n')[1:]:
            key = stanza.splitlines()[0][4:]
            if key in concepts:
                terms[key] = stanza.split('\n[Typedef]')[0]

    for key, stanza in terms.items():
        for predicate, target in re.findall(
                r'^(is_a|relationship: BFO:0000050|relationship: RO:0001025)[: ]+([A-Z]+:\d+)', stanza, re.M):
            if target in terms:
                edge(term(key), {'is_a': 'is-a', 'relationship: BFO:0000050': 'part-of',
                                 'relationship: RO:0001025': 'located-in'}[predicate], term(target))

    ids = {}
    for ref, data in atlas['sources'].items():
        add('ent:ref/' + ref, 'Evidence', **data)
    for trait in atlas['traits']:
        tid = trait['id']
        if 'ontology' in trait:
            key = term(trait['ontology']['id'])
            require(key in nodes and nodes[key]['label'] == trait['name']['en'], tid)
        else:
            key = 'ent:trait/' + tid
            add(key, 'TeachingTrait', label=trait['name']['en'], definition=trait['definition']['en'])
        ids[tid] = key
        nodes[key].update(zh=trait['name']['zh-CN'], trait=tid, scope=trait['scope']['en'],
                          limit=trait['limit']['en'])
        for ref in trait['sources']:
            edge(key, 'supported-by', 'ent:ref/' + ref)

    # Local assertions use the subject's reviewed trait references. Never infer
    # anatomical inclusion from a subclass link or translate location to part-of.
    for rel, pairs in {
        'is-a': [('elytra', 'forewing'), ('tegmen', 'forewing'), ('hemelytra', 'forewing')],
        'part-of': [('pronotum', 'prothorax'), ('prothorax', 'thorax'), ('mesothorax', 'thorax'),
                    ('metathorax', 'thorax'), ('scape', 'antenna'), ('pedicel', 'antenna'),
                    ('flagellum', 'antenna')],
        'located-in': [('antenna', 'head'), ('compound', 'head')],
        'homologous-to': [('haltere', 'hindwing')],
    }.items():
        for src, dst in pairs:
            edge(ids[src], rel, ids[dst])

    for trait, code in [('elytra', 'COLAO:0000000'), ('forewing', 'AISM:0000037'), ('pronotum', 'AISM:0000059')]:
        edge(ids[trait], 'related-term', term(code))
    for axis, char in matrix['characters'].items():
        key = 'ent:axis/' + axis
        add(key, 'Character', label=char['name'][1], zh=char['name'][0], exclusive=char.get('exclusive', False))
        for value, (zh, label) in char['values'].items():
            state = 'ent:state/' + axis + ':' + value
            add(state, 'State', label=label, zh=zh)
            edge(key, 'has-state', state)
    for axis, trait in dict(wing='forewing', covers='forewing', antenna='antenna', veins='vein',
                            hindleg='femur', pronotum='pronotum', stigma='pterostigma',
                            prolegs='proleg', scutellum='scutellum', cerci='cerci').items():
        edge(ids[trait], 'has-character', 'ent:axis/' + axis)
    for claim in morphology['claims']:
        key = 'ent:claim/' + claim['id']
        require(claims.digest_claim(morphology, claim) == claim['sha256'], key)
        add(key, 'Claim', status=claim['status'], citations=claim['sources'], sha256=claim['sha256'],
            statement=claims._value(morphology, claim), scope=claim['scope']['en'])
        for trait in claim['trait_ids']:
            edge(key, 'about', ids[trait])
    for n in tax['nodes']:
        add('ent:taxon/' + n['id'], 'Taxon', label=n['name'], rank=n['rank'], status=n['status'],
            url=n['reference'])
    orders = {n['name']: 'ent:taxon/' + n['id'] for n in tax['nodes'] if n['rank'] == 'order'}
    for n in tax['nodes']:
        if n.get('parent'):
            edge('ent:taxon/' + n['id'], 'parent-taxon', 'ent:taxon/' + n['parent'])
    for stage in ('larva', 'nymph', 'subimago', 'egg', 'pupa'):
        add('ent:state/stage:' + stage, 'State', label=stage)
        edge('ent:axis/stage', 'has-state', 'ent:state/stage:' + stage)
    for stage in ('adult', 'immature'):
        for order, feature, suffix, *variable in matrix[stage]:
            claim = 'ent:claim/claim.order.' + order.lower() + '.' + suffix
            require(nodes[claim]['status'] == 'source_checked' and nodes[claim]['citations'], claim)
            key = f'ent:reference/{stage}/{order}/{feature}'
            add(key, 'ReferenceForm', order=order, confidence='teaching', citations=nodes[claim]['citations'],
                scope=nodes[claim]['scope'], status='variable' if variable else 'typical')
            edge(key, 'has-character', 'ent:axis/' + feature.split(':')[0])
            edge(key, 'has-state', 'ent:state/' + feature)
            scope = stage if stage == 'adult' else 'nymph' if order == 'Odonata' else 'larva'
            edge(key, 'applicable-to', 'ent:state/stage:' + scope)
            edge(key, 'applicable-to', orders[order])
            edge(key, 'supported-by', claim)
    extra = dict(keys['additionalCharacters'])
    for traits in keys['traits'].values():
        for trait in traits:
            extra[trait] = keys['observables'][trait]
    for feature, (zh, label) in extra.items():
        add('ent:axis/' + feature, 'Character', label=label, zh=zh, exclusive=False)
        add('ent:state/' + feature, 'State', definition='Observed presence only')
        edge('ent:axis/' + feature, 'has-state', 'ent:state/' + feature)
        if feature in ids:
            edge(ids[feature], 'has-character', 'ent:axis/' + feature)
    for order, stage, *features in keys['references'] + [[o, 'adult', *ts] for o, ts in keys['traits'].items()]:
        prefix = keys['source']
        if order in ('Megaloptera', 'Raphidioptera'):
            prefix = prefix.removesuffix('order-')
        citation = 'ent:ref/ncsu-' + order
        for feature in features:
            key = f'ent:reference/{stage}/{order}/{feature}'
            add(key, 'ReferenceForm', order=order, confidence='teaching', status='typical',
                sex='male' if order == 'Strepsiptera' else 'unspecified', version=keys['version'])
            edge(key, 'has-character', 'ent:axis/' + feature.split(':')[0])
            edge(key, 'has-state', 'ent:state/' + feature)
            edge(key, 'applicable-to', 'ent:state/stage:' + stage)
            edge(key, 'applicable-to', orders[order])
            if feature in keys['traits'].get(order, []):
                trait = nodes[ids[feature]]
                nodes[key].update(scope=trait['scope'], limit=trait['limit'], status='scoped')
                edge(key, 'about', ids[feature])
                for src in nodes[ids[feature]]['supported-by']:
                    edge(key, 'supported-by', src)
            else:
                if citation not in nodes:
                    add(citation, 'Evidence', title='NC State · ENT 425 · ' + order, url=prefix + order.lower() + '/')
                edge(key, 'supported-by', citation)
    for rule in keys['scoped']:
        order, family = rule['order'], rule['scope']
        citation = 'ent:ref/ncsu-' + family
        add(citation, 'Evidence', title='NC State · ENT 425 · ' + family, url=rule['url'])
        for feature in rule['features']:
            key = f'ent:reference/adult/{order}/{family}/{feature}'
            add(key, 'ReferenceForm', order=order, confidence='teaching', status='scoped',
                scope=family, version=keys['version'])
            edge(key, 'has-character', 'ent:axis/' + feature.split(':')[0])
            edge(key, 'has-state', 'ent:state/' + feature)
            edge(key, 'applicable-to', 'ent:state/stage:adult')
            edge(key, 'applicable-to', orders[order])
            edge(key, 'supported-by', citation)
    for order, stage, topic, zh, en in json.loads((OUTPUT.parent/'ecology-context.json').read_bytes()):
        key = f'ent:order-ecology/{order}/{stage}/{topic}'
        add(key, 'Ecology', label=order + ' · ' + topic, stage=stage, statement={'zh':zh,'en':en},
            scope='Order-level examples only. No inference about a particular species or specimen.',
            confidence='literature', order=order)
        edge(key, 'about', orders[order])
        edge(key, 'supported-by', 'ent:ref/ncsu-' + order)
        if stage != 'unspecified':
            edge(key,'applicable-to','ent:state/stage:'+stage)
    ecology = read('ecology')
    for ref, data in ecology['sources'].items():
        add('ent:ecology-source/' + ref, 'Evidence', url=data['url'], title=data['title'])
    for row in ecology['facts'] + ecology['relationships']:
        key = 'ent:ecology/' + row['id']
        add(key, 'Ecology', label=row.get('topic', row.get('type')), scope=row['region']['en'],
            statement={'zh': row['summary']['zh-CN'], 'en': row['summary']['en']}, limit=row['limit']['en'],
            stage=row.get('stage', row.get('from', {}).get('stage')), objectStage=row.get('to', {}).get('stage'),
            confidence=row.get('evidence_type', 'literature'))
        if 'from' in row:
            edge(key, 'subject', 'ent:taxon/' + row['from']['taxon_id'])
            edge(key, 'object', 'ent:taxon/' + row['to']['taxon_id'])
        else:
            edge(key, 'about', 'ent:taxon/' + row['taxon_id'])
        for ref in row['sources']:
            edge(key, 'supported-by', 'ent:ecology-source/' + ref)
    for spot in atlas['hotspots']:
        mid = spot['media_id']
        m = media[mid]
        require(spot['verification'] == 'visual-checked' and
                m['files']['full_sha256'] == spot['full_sha256'], spot['id'])
        photo, region = 'ent:image/' + mid, 'ent:region/' + spot['id']
        if photo not in nodes:
            add(photo, 'Image', media=mid, sha256=spot['full_sha256'], url=BASE + m['files']['full_webp'],
                view=views.get(mid, {}).get('view', 'unknown'), stage=m.get('life_stage') or 'unknown',
                observation=m['source_page_url'], taxon=m['taxon_id'])
            edge(photo, 'about', 'ent:taxon/' + m['taxon_id'])
        add(region, 'Region', circle=[spot[k] for k in ('x', 'y', 'r')], method=spot['verification'])
        edge(region, 'source', photo)
        edge(region, 'depicts', ids[spot['trait_id']])
        edge(ids[spot['trait_id']], 'observed-in', region)
    return {'@context': {'@vocab': BASE + 'vocab/', 'ent': BASE + 'id/', 'circle': {'@container': '@list'},
                         **{rel: {'@id': BASE + 'vocab/' + rel, '@type': '@id'} for rel in RELATIONS}},
            '@graph': list(nodes.values())}


if __name__ == '__main__':
    graph = compile_graph(config.CACHE)
    OUTPUT.write_bytes((json.dumps(graph, ensure_ascii=False, separators=(',', ':')) + '\n').encode())
    print(Counter(n['@type'] for n in graph['@graph']))
    print({r: sum(len(n.get(r, [])) for n in graph['@graph']) for r in RELATIONS})
