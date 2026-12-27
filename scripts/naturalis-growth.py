"""Compare versioned public snapshots. Run from the repository root."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import subprocess


def snapshot(rev):
    def raw(name):
        path = f'app/public/data/{name}.json'
        if rev is None:
            return Path(path).read_bytes()
        return subprocess.check_output(['git', 'show', rev + ':' + path])

    media = json.loads(raw('media'))
    nodes = {n['id']: n for n in json.loads(raw('taxonomy'))['nodes']}
    manifest = raw('manifest')
    meta = json.loads(manifest)
    groups = defaultdict(list)
    for row in media:
        groups[row['order']].append(row)

    def summarize(rows):
        taxa = {m['taxon_id'] for m in rows if m['species']}
        accepted = [nodes[k]['authority'] for k in taxa if nodes[k]['status'] == 'aligned']
        assert None not in accepted and len(accepted) == len(set(accepted))
        genera = {nodes[k]['parent'] for k in taxa}
        stages = defaultdict(set)
        for m in rows:
            if (m['species'] and m['life_stage'] and m['annotation_source']
                    and m['observation_license'] in {'cc0', 'cc-by'}):
                stages[m['taxon_id']].add(m['life_stage'])
        return dict(names=len(taxa), accepted=len(accepted), images=len(rows),
                    observations=len({m['source_record_id'] for m in rows}),
                    genera=len(genera), families=len({nodes[g]['parent'] for g in genera}),
                    stageSpecies=len(stages), multiStageSpecies=sum(len(v)>1 for v in stages.values()))

    return dict(manifestSHA256=sha256(manifest).hexdigest(), version=meta['version'],
                totals=summarize(media), counts=meta['counts'], licenses=meta['license_summary'],
                observedSex=sum(bool(m['sex']) for m in media),
                identification=Counter(m['identification_confidence'] for m in media),
                orders={k:summarize(v) for k,v in sorted(groups.items())})


if __name__ == '__main__':
    data = {rev or 'working':snapshot(rev) for rev in
            ['v0.9.0','a33d82c2ab8f29244a3f14abf4e633b42c5a7664',None]}
    print(json.dumps(data, indent=2))
