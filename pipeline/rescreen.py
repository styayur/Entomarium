"""Stage a fresh continent-only projection. Fail closed on drift outside reviewed annotations."""
from collections import defaultdict
import argparse
import json
import hashlib
from pathlib import Path

from . import config, geo, intake
from .harvest import Client, now, read
from .intake import require, index, project_photo, project_taxon

WORK = config.CACHE / 'rescreen'


def dump(path, data):
    path.write_bytes((json.dumps(data, ensure_ascii=False, indent=2)+'\n').encode())


def blocks(t):
    status = t.get('conservation_statuses')
    reasons = ['taxon_flagged'] if t['flag_counts']['unresolved'] else []
    if not isinstance(status, list):
        return reasons + ['protection_unknown']
    if any(r.get('geoprivacy') != 'open' for r in status):
        return reasons + ['taxon_privacy']
    if any(type(r.get('iucn')) is not int or r['iucn'] >= 20 for r in status):
        return reasons + ['conservation_risk']
    if any(r.get('iucn') != 10 or r.get('status') != 'LC' for r in status):
        return reasons + ['conservation_review']
    return reasons


def project(o, restrictions):
    reasons = list(restrictions)
    if o.get('obscured') is not False or any(o.get(k, 'missing') not in (None, 'open')
                                            for k in ('geoprivacy', 'taxon_geoprivacy')):
        reasons.append('protected_location')
    if o['taxon'].get('threatened') is not False:
        reasons.append('threatened_or_unknown')
    if o.get('mappable') is not True:
        reasons.append('not_mappable')
    if reasons:
        return dict(withheld=reasons, observer=None, continent=None, month=None)
    places = set(o.get('place_ids') or []) & geo.CONTINENTS.keys()
    month = (o.get('observed_on_details') or {}).get('month')
    require(type(month) is int and 1 <= month <= 12, 'invalid month')
    return dict(withheld=[], observer=o['user']['login'], continent=next(iter(places)) if len(places)==1 else None,
                month=month)


def receipt(client, url):
    res = client.get(url)
    return (dict(source=url, checked=now(), sha256=hashlib.sha256(res.content).hexdigest()),
            index(res.json()['results'], 'id'))


def batches(client, proof, kind, ids):
    proof[kind] = []
    for i in range(0, len(ids), 25):
        batch = sorted(ids)[i:i+25]
        ref, data = receipt(client, f"{config.INAT_BASE}/{kind}/" + ','.join(map(str, batch)))
        require(data.keys() == set(batch), f'incomplete {kind} response')
        proof[kind].append(ref)
        print(kind, i+len(batch), 'of', len(ids), flush=True)
        for key in batch:
            yield data[key], ref['checked']


def refresh(client, approved, catalogue=None):
    WORK.mkdir(exist_ok=True)
    client.verify_terms()
    data = read(geo.ROOT/'geography.json')
    proof = read(geo.ROOT/'geography-source.json')
    countries = {}
    if catalogue:
        broad = read(catalogue)
        require(all(broad[k]==v for k,v in proof['catalogue'].items()), 'place catalogue receipt drift')
        countries = {int(r['id']):r['name'] for r in broad['places']
                     if r['admin_level']=='0' and r['place_type']=='12'}
        require(len(countries)==247, 'incomplete country list')
    pooled=defaultdict(set)
    traces={r['photo'] for r in read(config.DATA/'review/observations.json') if r['view']=='trace'}
    media = read(config.RELEASE_MEDIA/'media.json')
    geo.build_geography(media)
    refs, _ = geo._references(media)
    eligible = {k for k,v in refs.items() if v['resolved'] and v['license'] in geo.ALLOWED}
    taxa = index(intake.rows(intake.ROOT/'taxa.jsonl'), 'id')
    frozen = intake.rows(intake.ROOT/'photos.jsonl')
    live = {int(m['source_photo_id']) for m in media}
    groups = defaultdict(list)
    for p in frozen:
        if p['photo'] in live:
            groups[p['observation']].append(p)
    screen = proof['screening'] = {}
    for t, _ in batches(client, proof, 'taxa', {int(refs[k]['taxon_id'][5:]) for k in eligible}):
        old = taxa[t['id']]
        require(dict(project_taxon(t), checked=old['checked']) == old, f"lineage drift {t['id']}")
        screen[f"inat:{t['id']}"] = blocks(t)
    records = index(data['observations'], 'observation')
    changes = []
    for o, stamp in batches(client, proof, 'observations', eligible):
        oid = o['id']
        for p in groups[oid]:
            fresh = project_photo(o, p['photo'])
            diff = {k: [p.get(k),v] for k,v in fresh.items() if p.get(k) != v}
            require(set(fresh) == p.keys()-{'sha256_large','checked'}, 'projection changed')
            if diff:
                require(set(diff) <= {'stage','sex'} and approved.get(p['photo']) == diff,
                        f"unreviewed changes {p['photo']} {list(diff)}")
                changes.append(dict(photo=p['photo'], observation=oid, fields=diff, checked=stamp))
                p.update(fresh, checked=stamp)
        row = records[oid]
        current = project(o, screen[row['taxon_id']])
        # Preserve earlier continent hierarchy holds until independently resolved.
        if not row['withheld'] and row['continent'] is None:
            current['continent'] = None
        row.update(current, checked=stamp)
        if countries and not row['withheld'] and row['continent'] and all(
                p['photo'] not in traces for p in groups[oid]):
            found=set(o.get('place_ids') or []) & countries.keys()
            if len(found)==1:
                pooled[row['taxon_id'],found.pop()].add(row['observer'])
    require({r['photo'] for r in changes} == approved.keys(), 'expected changes missing')
    proof['continents'], places = receipt(client, proof['continents']['source'])
    require(places.keys() == geo.CONTINENTS.keys() and all(
        (places[k]['name'], places[k]['admin_level'], places[k]['place_type']) == (name, -10, 29)
        for k,name in geo.CONTINENTS.items()), 'continent definition drift')
    proof['snapshot'] = proof['continents']['checked']
    proof['blocked'] = {str(k):r['withheld'] for k,r in records.items() if r['withheld']}
    # A pending observation only leaves isolation after the same checks as the original corpus.
    geo._project(media, data, proof)
    dump(WORK/'geography.json', data)
    # Preserve historical byte formatting outside changed rows.
    originals = (intake.ROOT/'photos.jsonl').read_bytes().splitlines(keepends=True)
    revised = b''.join((json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n').encode()
                       if r['photo'] in approved else line for r,line in zip(frozen,originals,strict=True))
    (WORK/'photos.jsonl').write_bytes(revised)
    proof.update(geography_sha256=hashlib.sha256((WORK/'geography.json').read_bytes()).hexdigest(),
                 intake_sha256=hashlib.sha256(revised).hexdigest())
    dump(WORK/'geography-source.json', proof)
    if countries:
        summary=[dict(taxon_id=tid,place=k,name=countries[k]) for (tid,k),people in sorted(pooled.items())
                 if len(people)>=2]
        dump(WORK/'country-summary.json',dict(snapshot=proof['snapshot'],catalogue=proof['catalogue'],
             geography_sha256=proof['geography_sha256'],threshold=2,groups=summary))
    dump(WORK/'changes.json', dict(scope='observation annotations only', changes=changes,
         observations=len(eligible), taxa=len(screen), published=len(records)-len(proof['blocked'])))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalogue',type=Path,help='Broad places projection of the reviewed places catalogue')
    parser.add_argument('--reviewed', type=Path, help='Explicitly reviewed [photo, field diff, timestamp] changes')
    args = parser.parse_args()
    reviewed = read(args.reviewed)['changes'] if args.reviewed else []
    refresh(Client(), {pid: fields for pid,fields,_ in reviewed},args.catalogue)

