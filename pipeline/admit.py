"""Apply a hash-bound visual review ledger to the frozen collection, offline."""
from __future__ import annotations
import argparse
import json
from pathlib import Path
import shutil
import tempfile

from . import config, intake
from .harvest import read, REVIEW, ROOT
from .intake import require, index, rows
from .intake_stage import encode
from .validation.quality import is_near_duplicate, sha256_bytes


def digest(path):
    return sha256_bytes(path.read_bytes())


def data(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2) + '\n').encode()


def lines(records):
    return b''.join((json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode() for x in records)


def prepare(ledger):
    """Check the entire delta, including re-encoding, before touching tracked files."""
    tax = config.RELEASE_TAXA
    col = read(tax/'col-source.json')
    for file, sha in col['sha256'].items():
        require(digest(tax/file) == sha, 'authority snapshot drift')
    src = intake.ROOT
    taxa = index(rows(src/'taxa.jsonl'), 'id')
    photos = index(rows(src/'photos.jsonl'), 'photo')
    observations = {r['observation'] for r in photos.values()}
    names = {t['name'] for t in taxa.values()}
    keys = {x['target']['key'] for x in rows(tax/'col-match.jsonl') if x.get('target')}
    holdouts = read(config.DATA/'review/identification-v1.json')['cases']
    denied = {r['photo'] for r in read(src/'quarantine.json')['excluded'] + holdouts}
    observations.update(r['observation'] for r in holdouts)
    prior = rows(config.DERIVED/'media.jsonl') + rows(src/'additions.jsonl')
    hashes = [m['phash'] for m in prior]
    shas = {r['sha256_large'] for r in photos.values()} | {r['sha256'] for r in holdouts}
    chosen = []
    for pid, row in index(ledger, 'photo').items():
        require(type(pid) is int and row['decision'] in ('collection','hold'), 'unknown decision')
        if row['decision'] != 'collection':
            continue
        if pid in photos:
            require(photos[pid]['sha256_large'] == row['sha256'], 'changed prior approval')
            continue
        entry = read(REVIEW/f'candidate-{pid}.json')
        p,m,t,x = (entry[k] for k in ('photo','media','taxon','match'))
        tid = t['id']
        require(p['photo'] == pid and pid not in denied and p['observation'] not in observations
                and tid == p['taxon'] and tid not in taxa and t['name'] not in names
                and t['active'] and not t['provisional'] and t['rank'] == 'species', f'identity {pid}')
        usage = x['usage']
        require(not t['unresolved_flags'] and x['exact'] and x['doi']==col['doi'] and x['license']==col['license']
                and usage['status']=='ACCEPTED' and usage['rank']=='SPECIES' and usage['key'] not in keys
                and p['name']==x['name']==t['name']==usage['canonicalName']
                and all(x['classification'][r] == t['ancestors'][r][1] for r in intake.RANKS),
                f'crosswalk conflict {pid}')
        sha = p['sha256_large']
        require(row['sha256'] == sha and sha not in shas and len(sha)==64 and
                all(c in '0123456789abcdef' for c in sha), 'changed or duplicate input')
        raw = (ROOT/'sha256'/sha).read_bytes()
        require(sha256_bytes(raw) == sha and is_near_duplicate(m['phash'],hashes) is None, 'byte conflict')
        with tempfile.TemporaryDirectory() as tmp:
            expected = encode(p,raw,m['fetched_at'],Path(tmp))
            require(m == expected and m['files']['full_sha256']==row['full']
                    and m['files']['thumb_sha256']==row['thumb'], f'processing drift {pid}')
        for role in ('full','thumb'):
            path = Path(m['files'][role+'_webp'])
            require(not (config.APP_ASSETS.parent/path).exists()
                    and digest(REVIEW/path)==row[role], f'derivative conflict {pid}')
        chosen.append((p,m,t,x))
        names.add(t['name'])
        keys.add(usage['key'])
        taxa[tid] = t
        observations.add(p['observation'])
        shas.add(sha)
        hashes.append(m['phash'])
    return chosen


def publish(chosen):
    if not chosen:
        return
    src, tax = intake.ROOT, config.RELEASE_TAXA
    col = read(tax/'col-source.json')
    adult = config.DERIVED/'adult-exclusions.json'
    geo = config.DATA/'ecology/geography.json'
    proof = geo.with_name('geography-source.json')
    exclude, g, s = read(adult), read(geo), read(proof)
    evidence = read(tax/'col-evidence-naturalis.json')
    receipts = read(src/'naturalis.json')
    matches = []
    files = []
    for p,m,t,x in chosen:
        for role in ('full','thumb'):
            path = Path(m['files'][role+'_webp'])
            files.append((REVIEW/path, config.APP_ASSETS.parent/path))
        m['review'] = dict(status='approved', approved_for=['index','collection'],
            reviewer='Entomarium automated checks and agent visual review',
            notes='Collection only. No expert redetermination or adult key approval.')
        exclude[m['media_id']] = m['review']['notes']
        g['observations'].append(dict(observation=p['observation'],source=m['source_page_url'],
            taxon_id=m['taxon_id'],license=p['observation_license'],checked=p['checked'],
            continent=None,month=None,observer=None,withheld=['pending_screening']))
        s['blocked'][str(p['observation'])] = ['pending_screening']
        use = {k:v for k,v in x['usage'].items() if k not in ('genericName','specificEpithet','formattedName')}
        matches.append(dict(inat=t['id'],name=t['name'],doi=x['doi'],match='EXACT',usage=use,target=use,
            differences={},other_exact_or_same_name=[],reasons=[],notes=[],scope='name_and_lineage_match_only'))
        evidence.append(dict(taxon=t['id'],photo=p['photo'],observation=p['observation'],checked=p['checked'],
                             **{k:v for k,v in x.items() if k!='usage'},usage=use))
        receipts.append(dict(photo=p['photo'],observation=p['observation'],taxon=p['taxon'],
            extension=p.get('file_ext','jpg'),checked=p['checked'],sha256=p['sha256_large'],
            usage='collection',review='agent_visual'))
    edits = {geo:data(g),adult:data(dict(sorted(exclude.items()))),src/'naturalis.json':data(receipts),
             tax/'col-evidence-naturalis.json':data(evidence),
             tax/'col-match.jsonl':(tax/'col-match.jsonl').read_bytes()+lines(matches)}
    for i,name in enumerate(('photos','additions','taxa')):
        target = src/(name+'.jsonl')
        edits[target] = target.read_bytes() + lines(r[i] for r in chosen)
    s.update(geography_sha256=sha256_bytes(edits[geo]), intake_sha256=sha256_bytes(edits[src/'photos.jsonl']))
    edits[proof] = data(s)
    col['retrieved'] = max(r['checked'] for r in evidence)
    require(col['updates'][-1]['evidence']=='col-evidence-naturalis.json', 'unexpected authority version')
    col['updates'][-1].update(retrieved=col['retrieved'],matched_species=len(evidence))
    for name in col['sha256']:
        if tax/name in edits:
            col['sha256'][name] = sha256_bytes(edits[tax/name])
    edits[tax/'col-source.json'] = data(col)
    backup = {p:p.read_bytes() for p in edits}
    copied = []
    try:
        for original, target in files:
            with target.open('xb') as dest:
                copied.append(target)
                dest.write(original.read_bytes())
        for path, content in edits.items():
            path.write_bytes(content)
    except BaseException:
        for path, content in backup.items():
            path.write_bytes(content)
        for path in copied:
            path.unlink(missing_ok=True)
        raise


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ledger', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    selected = prepare(read(args.ledger))
    if args.write:
        publish(selected)
    print('Applied' if args.write else 'Prepared', len(selected))

