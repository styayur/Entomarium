import json
from pathlib import Path
import unittest

from pipeline.contributions import impact
from pipeline.exchange import load_tables, occurrences
from pipeline.expansion import priority
from pipeline.intake import ORDERS


class Naturalis(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tables = load_tables(Path("app/public"))

    def test_screened_occurrences(self):
        geo = self.tables["geography"]
        rows = occurrences(self.tables)["@graph"]
        self.assertEqual(len(rows), len(geo["observations"]))
        self.assertEqual({r["@id"] for r in rows}, {r["source"] for r in geo["observations"]})
        for r in rows:
            self.assertEqual(r["@id"], r["occurrenceID"])
            self.assertFalse(set(r) - {"@id", "@type", "occurrenceID", "taxonID", "basisOfRecord",
                                       "scientificName", "license", "recordedBy", "continent", "month",
                                       "lifeStage", "sex","identificationRemarks"})
            self.assertTrue(r["identificationRemarks"])
            self.assertFalse(r.get("lifeStage")=="egg" and r.get("sex"))
        with self.assertRaises(ValueError):
            occurrences({**self.tables, "geography": {**geo, "observations": geo["observations"] * 2}})

    def test_rare_orders_first(self):
        self.assertEqual(priority([{"order": "Diptera"}])[-1], next(k for k,v in ORDERS.items() if v=="Diptera"))

    def test_withheld_mayfly_annotations(self):
        photos = {m['media_id']:m for m in self.tables['media']}
        entries = {r['@id']:r for r in occurrences(self.tables)['@graph']}
        self.assertNotIn('med:687993264', photos)
        self.assertNotIn('https://www.inaturalist.org/observations/376294318', entries)
        for pid in (295294722, 320355075, 341908034):
            mid = f'med:{pid}'
            self.assertIsNone(photos[mid]['life_stage'])
            self.assertFalse(photos[mid]['adult_key'])
            self.assertNotIn('lifeStage', entries.get(photos[mid]['source_page_url'], {}))
            self.assertIn('亚成虫', self.tables['taxonomy']['imageObservations'][mid]['note'])

    def test_collection_boundary(self):
        admitted = json.loads(Path("data/intake/naturalis.json").read_bytes())
        photos = {m["source_photo_id"]: m for m in self.tables["media"]}
        public = {o["observation"] for o in self.tables["geography"]["observations"]}
        matches = json.loads(Path("data/taxonomy/col-evidence-naturalis.json").read_bytes())
        self.assertEqual(len(admitted), len(matches))
        self.assertEqual(len({p["observation"] for p in admitted}), len(admitted))
        self.assertEqual(len({p["sha256"] for p in admitted}), len(admitted))
        blocked = json.loads(Path("data/ecology/geography-source.json").read_bytes())["blocked"]
        accepted = {n["id"]: n.get("authority") for n in self.tables["taxonomy"]["nodes"]}
        for row in admitted:
            m = photos[str(row["photo"])]
            self.assertFalse(m["adult_key"])
            self.assertEqual(row["sha256"], m["integrity"]["sha256_original"])
            self.assertEqual(row["observation"] in public, str(row["observation"]) not in blocked)
            self.assertEqual(row["observation"], int(m["source_record_id"]))
            hit, = [x for x in matches if x["photo"] == row["photo"]]
            self.assertTrue(hit["exact"])
            self.assertEqual(hit["taxon"], row["taxon"])
            self.assertEqual(accepted[m["taxon_id"]], "COL:" + hit["usage"]["key"])
            self.assertEqual(hit["usage"]["canonicalName"], m["species"])
            self.assertEqual(hit["classification"]["family"], m["family"])

    def test_withdrawal_reaches_bundled_examples(self):
        self.assertIn("bundle/viewpoints.json", impact("med:777971136")["public_references"])
        self.assertIn("bundle/transfer-v1.json", impact("med:777974676")["public_references"])
        self.assertIn("api/v1/occurrences.jsonld", impact("med:777984524")["public_references"])

    def test_viewpoints(self):
        media = {m["media_id"]: m for m in self.tables["media"]}
        views = json.loads(Path("data/review/viewpoints.json").read_bytes())
        for row in views:
            m = media[row["media_id"]]
            self.assertEqual(row["full_sha256"], m["files"]["full_sha256"])
            if not row["trait_id"]:
                self.assertFalse(m["adult_key"])
                continue
            self.assertTrue(any(h["media_id"] == row["media_id"] and h["trait_id"] == row["trait_id"]
                                and h["full_sha256"] == row["full_sha256"] for h in self.tables["atlas"]["hotspots"]))

    def test_frozen_transfer(self):
        frozen = json.loads(Path("data/review/transfer-v1.json").read_bytes())
        bank = self.tables["practice"]["items"]
        media = {m["media_id"]: m for m in self.tables["media"]}
        excluded = {oid for q in bank if q["split"] == "train" for oid in q["observationIds"]}
        excluded.update(media[mid]["source_record_id"] for q in self.tables["quizzes"] for mid in q["media_ids"])
        for name in ("ecology", "taxonomy", "morphology"):
            data = json.dumps(self.tables[name])
            excluded.update(m["source_record_id"] for mid, m in media.items() if '"'+mid+'"' in data)
        self.assertEqual(len(frozen), 5)
        concepts = set()
        for row in frozen:
            q = row["item"]
            self.assertIn(q, bank)
            self.assertEqual(q["split"], "test")
            self.assertNotIn(q["trait"], concepts)
            concepts.add(q["trait"])
            self.assertTrue(q["observationIds"])
            self.assertTrue(excluded.isdisjoint(q["observationIds"]))
            excluded.update(q["observationIds"])
            self.assertEqual(media[q["mediaIds"][0]]["files"]["full_sha256"], row["sha256"])
