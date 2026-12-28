"""Freeze coarse context for ablation. No coordinates, raw records or inferred habitats."""
import json

from . import harvest, intake, rescreen
from .scientia_sample import FROZEN


def snapshot():
    cases = harvest.read(FROZEN)['cases']
    by_obs = intake.index(cases, 'observation')
    client = harvest.Client()
    client.verify_terms()
    proof = {}
    ids = {harvest.read(harvest.REVIEW / f"candidate-{c['photo']}.json")['photo']['taxon'] for c in cases}
    screen = {t['id']: rescreen.blocks(t) for t, _ in rescreen.batches(client, proof, 'taxa', ids)}
    records = {}
    for o, checked in rescreen.batches(client, proof, 'observations', set(by_obs)):
        row = by_obs[o['id']]
        p = intake.project_photo(o, row['photo'])
        intake.require(p['observation_license'] == row['recordLicense'] and p['license'] == row['license']
                       and p['name'] == row['expected']['species'] and not p['disagreements']
                       and p['grade'] == 'research', 'source drift')
        info = rescreen.project(o, screen[p['taxon']])
        records[row['case']] = dict(continent=info['continent'], observer=info['observer'], checked=checked)
    return dict(proof=proof, records=records)


if __name__ == '__main__':
    target = FROZEN.with_name('scientia-context.json')
    result = snapshot()
    with target.open('xb') as out:
        out.write((json.dumps(result, ensure_ascii=False, indent=2)+'\n').encode())
    print('Public continent observations', sum(bool(o['continent']) for o in result['records'].values()))
