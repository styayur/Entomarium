"""Observation provenance, privacy and integrity checks against frozen sources."""
import copy
import json
import unittest
from collections import Counter
from unittest.mock import patch

from pipeline import config, geo


class GeographyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.media = json.loads((config.RELEASE_MEDIA / "media.json").read_bytes())
        cls.input = json.loads((geo.ROOT / "geography.json").read_bytes())
        cls.proof = json.loads((geo.ROOT / "geography-source.json").read_bytes())
        cls.public = geo.build_geography(cls.media)

    def test_public_coverage_and_observation_attribution(self):
        items = self.public["observations"]
        ids = {r["observation"] for r in items}
        whole = {int(m["source_record_id"]) for m in self.media}
        blocked = set(map(int, self.proof["blocked"]))
        self.assertEqual(len(ids), len(items))
        self.assertEqual(ids, whole - blocked)
        self.assertEqual(blocked - whole, {376294318})
        self.assertEqual(self.public["counts"], dict(total=len(whole), published=1747, withheld=len(blocked & whole),
                                                    continent=1742, month=1747))
        self.assertEqual(Counter(r["license"] for r in items), {"cc-by": 1272, "cc0": 475})
        self.assertEqual(len({r["taxon_id"] for r in items}), 787)
        self.assertEqual(len(self.public["countryAggregates"]),327)
        for r in self.public["countryAggregates"]:
            self.assertEqual(set(r),{"taxon_id","place","name"})
            self.assertGreaterEqual(len({a["observer"] for a in items if a["taxon_id"]==r["taxon_id"]}),2)
        self.assertEqual(len(self.public["continents"]), 6)
        self.assertEqual(self.public["licenses"]["cc-by"]["url"], "https://creativecommons.org/licenses/by/4.0/")
        self.assertEqual(self.public["licenses"]["cc0"]["url"], "https://creativecommons.org/publicdomain/zero/1.0/")
        for r in items:
            self.assertEqual(set(r), set(geo.PUBLIC_FIELDS))
            self.assertTrue(r["observer"])
            self.assertEqual(r["source"], f"https://www.inaturalist.org/observations/{r['observation']}")
            self.assertIn(r["continent"], (None, *geo.CONTINENTS))
            self.assertIn(r["month"], range(1, 13))
        for row in self.input["observations"]:
            if row["withheld"]:
                self.assertNotIn(row["observation"], ids)
                self.assertTrue(all(row[k] is None for k in ("month", "continent", "observer")))

    def test_no_finer_grained_fields(self):
        banned = {"country", "country_id", "region", "state", "city", "location", "place_ids", "place_guess",
                  "coordinates", "latitude", "longitude", "lat", "lng", "geojson", "observed_on",
                  "datetime", "date", "year", "day", "description", "address"}
        def check(node):
            if isinstance(node, dict):
                self.assertFalse(node.keys() & banned)
                for val in node.values():
                    check(val)
            elif isinstance(node, list):
                for val in node:
                    check(val)
        for obj in (self.public, self.input, self.proof):
            check(obj)

    def test_omitted_duplicate_or_changed_observations(self):
        for kind in ("missing", "duplicate", "withdrawn", "extra", "credit", "country", "bad_month",
                     "month_type", "stale", "license", "taxon", "source", "region"):
            data = copy.deepcopy(self.input)
            rows = data["observations"]
            first = next(r for r in rows if not r["withheld"])
            if kind == "missing":
                rows.pop()
            elif kind == "duplicate":
                rows.append(first)
            elif kind == "withdrawn":
                first["withheld"] = ["protected_location"]
            elif kind == "extra":
                first["location"] = None
            elif kind == "region":
                data["continents"][str(first["continent"])]["name"] = "invalid"
            else:
                field, value = {
                    "credit": ("observer", "incorrect"), "country": ("continent", 1),
                    "bad_month": ("month", 13), "month_type": ("month", True),
                    "stale": ("checked", "2000-01-01T00:00:00+00:00"), "license": ("license", "cc-by-nc"),
                    "taxon": ("taxon_id", "inat:1"), "source": ("source", "https://example.org"),
                }[kind]
                first[field] = value
            with self.subTest(kind=kind), self.assertRaises(ValueError):
                geo._project(self.media, data, self.proof)

    def test_privacy_cannot_be_bypassed(self):
        for reason in ("license_restricted", "unresolved_identification", "protected_location",
                       "taxon_privacy", "conservation_risk", "conservation_review", "threatened_or_unknown"):
            for key in ("month", "continent", "observer", "withheld"):
                data = copy.deepcopy(self.input)
                hidden = next(r for r in data["observations"] if reason in r["withheld"])
                hidden[key] = {"month": 1, "continent": 97394, "observer": "hidden", "withheld": []}[key]
                with self.subTest(reason=reason, key=key), self.assertRaises(ValueError):
                    geo._project(self.media, data, self.proof)

    def test_stale_receipts_and_modified_files(self):
        for kind in ("missing", "time", "place", "screen", "digest"):
            proof = copy.deepcopy(self.proof)
            if kind == "missing":
                proof["observations"].pop()
            elif kind == "time":
                proof["taxa"][0]["checked"] = "2000-01-01T00:00:00+00:00"
            elif kind == "place":
                proof["continents"]["source"] = "https://example.org"
            elif kind == "screen":
                proof["screening"].popitem()
            else:
                proof["observations"][0]["sha256"] = ""
            with self.subTest(kind=kind), self.assertRaises(ValueError):
                geo._project(self.media, self.input, proof)
        with patch.object(geo, "sha256") as digest:
            digest.return_value.hexdigest.return_value = "0" * 64
            with self.assertRaisesRegex(ValueError, "changed geography"):
                geo.build_geography(self.media)

    def test_inconsistent_or_duplicate_media_rejected(self):
        for changed in (self.media[1:], self.media + [self.media[0]]):
            with self.assertRaises(ValueError):
                geo.build_geography(changed)
        for field, value in (("source_record_id", "1"), ("observation_license", "other"),
                             ("source_page_url", "https://example.org")):
            with self.subTest(field=field), self.assertRaises(ValueError):
                geo.build_geography([{**self.media[0], field: value}] + self.media[1:])
