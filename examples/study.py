"""Count independent source observations and trace the evidence behind one photograph."""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import csv
import json

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT if (ROOT / 'api').is_dir() else ROOT / 'app/public'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('media', nargs='?', default='med:777984524')
    wanted = parser.parse_args().media
    api = BASE / 'api/v1'
    with (api / 'nodes.jsonl').open(encoding='utf8') as src:
        nodes = {row['id']: row for row in map(json.loads, src)}
    if nodes.get(wanted, {}).get('kind') != 'Media':
        parser.error('unknown media ID')
    links = defaultdict(list)
    with (api / 'edges.csv').open(encoding='utf8', newline='') as src:
        for row in csv.DictReader(src):
            links[row['source'], row['relation']].append(row['target'])

    # A second photograph of the same observation does not add an observation.
    media = json.loads((BASE / 'data/media.json').read_bytes())
    observations = {(row['source'], row['source_record_id']): row['order'] for row in media}
    print(len(media), 'images from', len(observations), 'source observations')
    for order, n in sorted(Counter(observations.values()).items()):
        print(order, n)

    for specimen in links[wanted, 'depicts']:
        for taxon in links[specimen, 'classified_as']:
            print('Source identification', nodes[taxon]['label'], nodes[taxon]['confidence'])
    for mark in links[wanted, 'annotated_by']:
        for trait in links[mark, 'shows']:
            print(mark, nodes[trait]['label'], nodes[trait]['confidence'])
            for evidence in links[trait, 'cites']:
                print(nodes[evidence]['label'], nodes[evidence].get('url', ''))
    print(json.loads((api / 'licenses.json').read_bytes())['media'][wanted]['credit'])


if __name__ == '__main__':
    main()
