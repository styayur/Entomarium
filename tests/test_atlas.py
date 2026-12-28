"""Regression and adversarial checks for the offline illustrated glossary."""
import copy
import hashlib
import json
import unittest
from pathlib import Path

from pipeline.atlas import RULES, load_atlas, validate_atlas


ROOT = Path(__file__).resolve().parents[1]


class AtlasTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.photos = json.loads((ROOT / "data/media/media.json").read_text(encoding="utf-8"))
        cls.atlas = load_atlas()

    def test_corpus_and_assets(self):
        result = validate_atlas(self.atlas, self.photos)
        marks = self.atlas["hotspots"]
        self.assertEqual(result["annotated_media"], len({h["media_id"] for h in marks}))
        self.assertGreaterEqual(result["annotated_media"], 100)
        self.assertGreaterEqual(result["traits"], 120)
        # The original adult key is frozen at 12 orders. Eight more orders
        # have independently reviewed image regions in Scientia.
        illustrated = {"Ephemeroptera", "Raphidioptera", "Psocodea", "Megaloptera",
                       "Zygentoma", "Mecoptera", "Plecoptera", "Trichoptera"}
        self.assertEqual({h["order"] for h in marks}, set(RULES) | illustrated)
        reviewed = {f"med:{row['photo']}": row for file in (ROOT/"docs/audit/scientia").glob("review-*.json")
                    for row in json.loads(file.read_bytes()) if row["decision"] == "collection"}
        for h in marks:
            if h["order"] in illustrated or h["media_id"] in reviewed:
                proof = reviewed[h["media_id"]]
                self.assertEqual(h["full_sha256"], proof["full"])
                self.assertIn({k:h[k] for k in ("trait_id","x","y","r")}, proof["marks"])
        photos = {m["media_id"]: m for m in self.photos}
        by_id = {h["media_id"]: h for h in marks}
        for mid, mark in by_id.items():
            with self.subTest(media=mid):
                photo = photos[mid]
                asset = ROOT / "app/public" / photo["files"]["full_webp"]
                self.assertEqual(hashlib.sha256(asset.read_bytes()).hexdigest(), mark["full_sha256"])

    def test_teaching_scope(self):
        self.assertEqual({k["order"]: k["trait_id"] for k in self.atlas["key"]}, RULES)
        self.assertEqual({t["id"] for t in self.atlas["traits"] if t["grade"] == "supporting"},
                         set(RULES.values()))
        # Convergence: a grasping foreleg occurs on both a mantis and a mantisfly.
        orders = {h["order"] for h in self.atlas["hotspots"] if h["trait_id"] == "raptorial"}
        self.assertTrue({"Neuroptera", "Mantodea"}.issubset(orders))
        # A cricket with beetle-like forewings must not get an elytra label.
        cricket = {h["trait_id"] for h in self.atlas["hotspots"] if h["media_id"] == "med:777753615"}
        self.assertIn("trig", cricket)
        self.assertNotIn("elytra", cricket)

    def test_family_comparison_examples(self):
        # These particular photographs illustrate structures. They do not
        # imply that a structure is exclusive to the family shown.
        examples = {
            "med:777983242": ("Mordellidae", {"pointed_abdomen", "wedge_body"}),
            "med:777689872": ("Asilidae", {"bristled_legs"}),
            "med:777563855": ("Miridae", {"corium", "cuneus", "hemelytral_membrane"}),
            "med:777823497": ("Formicidae", {"postpetiole", "gaster"}),
            "med:775003097": ("Sesiidae", {"clear_patch"}),
            "med:777783871": ("Gomphidae", {"eye_gap", "nodus", "antenodal"}),
            "med:777705839": ("Acrididae", {"antenna_ratio"}),
        }
        traits = {t["id"]: t for t in self.atlas["traits"]}
        images = {m["media_id"]: m for m in self.photos}
        for mid, (family, expected) in examples.items():
            with self.subTest(media=mid):
                self.assertEqual(images[mid]["family"], family)
                marks = [h for h in self.atlas["hotspots"]
                         if h["media_id"] == mid and h["trait_id"] in expected]
                self.assertEqual({h["trait_id"] for h in marks}, expected)
                self.assertEqual(len({(h["x"], h["y"]) for h in marks}), len(marks))
                for tid in expected:
                    self.assertEqual(traits[tid]["grade"], "auxiliary")
                    self.assertNotIn(tid, RULES.values())

    def test_forbid_silent_replacement(self):
        first = self.atlas["hotspots"][0]
        index = next(i for i, m in enumerate(self.photos) if m["media_id"] == first["media_id"])
        photos = list(self.photos)
        original = photos[index]
        for patch in ({"files": {**original["files"], "full_sha256": "a" * 64}},
                      {"order": "UNKNOWN"}):
            photos[index] = {**original, **patch}
            with self.assertRaisesRegex(ValueError, "fresh visual review"):
                validate_atlas(self.atlas, photos)

    def test_unknown_schema(self):
        for version in (None, True, 0, 2, "1"):
            with self.subTest(version=version), self.assertRaisesRegex(ValueError, "schema"):
                validate_atlas({**self.atlas, "schema_version": version}, self.photos)

    def test_invalid_evidence_and_positions(self):
        for section, changes in {
            "traits": [{"aliases": [""]}, {"sources": []}, {"sources": ["missing"]},
                       {"limit": {"en": "translation missing"}}, {"verification": "pending"},
                       {"confidence": "certain"}, {"grade": "absolute"}, {"grade": "auxiliary"}],
            "hotspots": [{"x": False}, {"y": float("nan")}, {"r": 0}, {"x": -0.1}, {"y": 1.5},
                         {"media_id": "gone"}, {"verification": "pending"}, {"trait_id": "missing"},
                         {"id": "spot.123.unreviewed"}],
            "key": [{"hint": {}}, {"order": "unknown"}, {"trait_id": "head"}],
        }.items():
            for patch in changes:
                with self.subTest(section=section, patch=patch), self.assertRaises(ValueError):
                    rows = list(self.atlas[section])
                    rows[0] = {**rows[0], **patch}
                    validate_atlas({**self.atlas, section: rows}, self.photos)

    def test_no_promotion_of_auxiliary_traits(self):
        atlas = copy.deepcopy(self.atlas)
        next(t for t in atlas["traits"] if t["id"] == "club")["grade"] = "supporting"
        with self.assertRaises(ValueError):
            validate_atlas(atlas, self.photos)

    def test_duplicate_and_missing_records(self):
        for section in ("traits", "hotspots", "key"):
            rows = self.atlas[section]
            with self.subTest(section=section), self.assertRaisesRegex(ValueError, "duplicate"):
                validate_atlas({**self.atlas, section: rows + [rows[0]]}, self.photos)
        with self.assertRaisesRegex(ValueError, "missing order"):
            validate_atlas({**self.atlas, "key": self.atlas["key"][:-1]}, self.photos)

    def test_rule_conflict_and_source_safety(self):
        atlas = copy.deepcopy(self.atlas)
        atlas["key"][0]["order"], atlas["key"][1]["order"] = (
            atlas["key"][1]["order"], atlas["key"][0]["order"])
        with self.assertRaisesRegex(ValueError, "conflicting"):
            validate_atlas(atlas, self.photos)
        atlas = copy.deepcopy(self.atlas)
        atlas["sources"]["lab"]["url"] = "javascript:void(0)"
        with self.assertRaisesRegex(ValueError, "citation URL"):
            validate_atlas(atlas, self.photos)


if __name__ == "__main__":
    unittest.main()
