"""Mask a disjoint, exploratory replication. Does not alter the certification sample."""
import argparse
import json
from pathlib import Path
from . import config, harvest, intake
from .scientia_sample import FROZEN, select


def vocabulary():
    matrices = config.DATA / 'morphology'
    keys = harvest.read(matrices / 'scientia-keys.json')
    base = harvest.read(matrices / 'character-matrix.json')
    labels = {**keys['additionalCharacters'], **keys['observables']}
    for axis, row in base['characters'].items():
        if axis != 'stage':
            labels.update({axis+':'+item: label for item, label in row['values'].items()})
    return {k: v[1] for k, v in sorted(labels.items())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ledger',type=Path)
    args = parser.parse_args()
    frame = [int(line.split()[1]) for line in args.ledger.read_text().splitlines() if ' review ' in line]
    original = harvest.read(FROZEN)
    intake.require(not set(frame).intersection(original['frame']), 'Repeated intake')
    folder = config.CACHE / 'scientia-replication'
    result = select(frame,folder,additional=original['cases'],prefix='R')
    dictionary = vocabulary()
    result['vocabulary'] = dictionary
    result['scope'] = 'Exploratory replication only. Never pool with the frozen benchmark.'
    target = FROZEN.with_name('scientia-replication.json')
    with target.open('x',encoding='utf-8',newline='\n') as f:
        json.dump(result,f,ensure_ascii=False,indent=2)
        f.write('\n')
    (folder/'vocabulary.json').write_text(json.dumps(dictionary,indent=2),encoding='utf8')
    print(len(result['cases']), 'masked observations')


if __name__ == '__main__':
    main()
