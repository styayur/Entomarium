"""Reproducible evidence boundaries for teaching profiles and quarantined raw XML."""
import json
from pathlib import Path
import unittest

from pipeline.scientia_literature import section, treatments, OUTPUT


class Literature(unittest.TestCase):
    def test_extract_without_promoting_prose(self):
        fixture = b'<document><subSubSection id="s" type="description">worker has long mandibles; rarely red. <figureCitation id="p"/></subSubSection></document>'
        record = treatments(fixture)
        self.assertEqual(record['status'], 'unreviewed section locators only')
        row = record['sections'][0]
        self.assertEqual(row['objects'], ['p'])
        self.assertEqual(set(row['signals']), {'character','exception','sexStage'})
        self.assertNotIn('mandibles', json.dumps(record))
        with self.assertRaises(ValueError):
            treatments(b'<!DOCTYPE x><document/>')

    def test_only_named_sections(self):
        raw = b'<script>hidden</script>Spot ID Key Characters: <b>one</b> &amp; two Return To: navigation'
        self.assertEqual(section(raw), 'one & two')
        with self.assertRaises(ValueError):
            section(b'<html>not a key</html>')

    def test_no_silent_family_aliases(self):
        rows = json.loads(OUTPUT.read_bytes())['profiles']
        nodes = {r['id']: r for r in json.loads(Path('app/public/data/taxonomy.json').read_bytes())['nodes']}
        for row in rows:
            ids = [r['id'] for r in nodes.values() if r['rank']=='family' and r['name']==row['family']
                   and nodes[r['parent']]['name']==row['order']]
            self.assertEqual(ids, [row['localTaxon']] if row['localTaxon'] else [])
