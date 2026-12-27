"""Offline regression checks for the order, glossary and comparison evidence."""
import copy
import json
import unittest
from unittest.mock import Mock, patch

from pipeline import claims, config, knowledge
from pipeline.atlas import load_atlas


class MorphologyClaimsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = (
            {"order_diag": knowledge.ORDER_DIAG, "trait_groups": knowledge.TRAIT_GROUPS,
             "comparison_notes": knowledge.COMPARISON_NOTES, "pairs": config.CONFUSABLE_PAIRS},
            load_atlas(),
            json.loads(claims.SOURCE.read_bytes()),
        )

    def setUp(self):
        self.m, self.a, self.review = copy.deepcopy(self.fixture)

    def bind(self):
        source = Mock()
        source.read_bytes.return_value = json.dumps(self.review).encode()
        with patch.object(claims, "SOURCE", source):
            return claims.bind_claims(self.m, self.a)

    def reject(self):
        with self.assertRaises(ValueError):
            self.bind()

    def test_complete_deterministic_and_read_only(self):
        rows = claims.bind_claims(self.m, self.a)
        self.assertEqual(rows, self.bind())
        self.assertEqual((self.m, self.a, self.review), self.fixture)
        coverage = {kind: sum(row["kind"] == kind for row in rows) for kind in claims.LOCATORS}
        self.assertEqual(coverage, {"order_feature": 43, "order_caveat": 12, "trait": 28, "comparison": 12})
        for row in rows:
            self.assertEqual(row["sha256"], claims.digest_claim(self.m, row))
            self.assertNotIn("revision", row)
            self.assertNotIn("binding_sha256", row)
            self.assertTrue(all(s["url"].startswith("https://") and s["section"] for s in row["sources"]))

    def test_self_attestation_cannot_override_review(self):
        self.m["claims"] = [{"status": "source_checked", "confidence": "expert"}]
        self.review["records"][0]["status"] = "pending"
        self.reject()

    def test_disallow_confidence_promotion(self):
        self.review["records"][0]["confidence"] = "species"
        self.reject()

    def test_english_only_drift(self):
        self.m["order_diag"]["Lepidoptera"]["features_en"][0] += " in every species"
        self.reject()

    def test_chinese_only_drift(self):
        self.m["order_diag"]["Blattodea"]["caveat_zh"] = "所有种类都扁平。"
        self.reject()

    def test_missing_translation(self):
        self.m["order_diag"]["Diptera"]["features_en"].pop()
        self.reject()

    def test_unreviewed_new_feature(self):
        order = self.m["order_diag"]["Odonata"]
        for lang in ("zh", "en"):
            order["features_" + lang].append("new")
        self.reject()

    def test_terminology_grade_is_bound(self):
        self.m["trait_groups"]["wings"]["elytra"]["grade"] = "defining-for-Coleoptera"
        self.reject()

    def test_comparison_basis_is_bound(self):
        self.m["comparison_notes"]["beetle_vs_bug"]["basis"] = "colour"
        self.reject()

    def test_removed_comparison(self):
        self.m["pairs"].pop()
        self.reject()

    def test_duplicate_and_missing_rows(self):
        self.review["records"].pop()
        self.reject()
        self.review["records"].append(copy.deepcopy(self.review["records"][0]))
        self.reject()

    def test_invalid_index(self):
        self.review["records"][0]["index"] = False
        self.reject()

    def test_wrong_but_existing_source(self):
        self.review["records"][0]["source_ids"] = ["ear06"]
        self.reject()

    def test_unknown_atlas_trait(self):
        self.review["records"][0]["trait_ids"] = ["unknown"]
        self.reject()

    def test_reassigned_atlas_trait(self):
        self.review["records"][0]["trait_ids"] = ["cerci"]
        self.reject()

    def test_unverified_atlas_trait(self):
        next(t for t in self.a["traits"] if t["id"] == "scales")["verification"] = "pending"
        self.reject()

    def test_atlas_key_reassigned(self):
        next(k for k in self.a["key"] if k["order"] == "Lepidoptera")["trait_id"] = "forceps"
        self.reject()

    def test_disagreement_with_shared_source(self):
        self.a["sources"]["lep"]["url"] = self.a["sources"]["odo"]["url"]
        self.reject()

    def test_insecure_source(self):
        self.review["sources"]["ear06"]["url"] = "javascript:alert(1)"
        self.reject()

    def test_omitted_citation(self):
        self.review["records"][0]["source_ids"] = []
        self.reject()

    def test_omitted_scope(self):
        self.review["records"][0]["scope"]["en"] = " "
        self.reject()

    def test_revision_requires_distinct_old_hash(self):
        rec = next(r for r in self.review["records"] if "revision" in r)
        rec["revision"]["previous_sha256"] = rec["sha256"]
        self.reject()
