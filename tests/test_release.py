from copy import deepcopy
import json
import unittest

from pipeline import config
from pipeline.release_checks import validate_release
from pipeline.confusable import resolve_taxon_id

ROOT = config.APP_ASSETS.parent


def rows(name):
    return json.loads((ROOT / "data" / f"{name}.json").read_bytes())


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.taxa, self.media, self.questions = map(rows, ("taxa", "media", "quizzes"))

    def check(self):
        validate_release(self.taxa, self.media, self.questions, ROOT)

    def test_corrupt_digest(self):
        self.media[0]["files"]["thumb_sha256"] = "0"*64
        with self.assertRaisesRegex(ValueError, "file changed"):
            self.check()

    def test_license_url(self):
        self.media[0]["license"]["url"] = "https://example.com/"
        with self.assertRaisesRegex(ValueError,"licence"):
            self.check()

    def test_ancestry(self):
        t = next(t for t in self.taxa if t["rank"]=="species")
        t["lineage"]["genus"] = deepcopy(t["lineage"]["family"])
        with self.assertRaisesRegex(ValueError,"ancestry cycle"):
            self.check()

    def test_no_quiz_with_duplicate_answers(self):
        q = self.questions[0]
        q["options"].append(deepcopy(q["options"][0]))
        with self.assertRaisesRegex(ValueError,"duplicate option_id"):
            self.check()

    def test_incorrect_localization(self):
        a,b = self.questions[0]["options"][:2]
        a["label"], b["label"] = b["label"], a["label"]
        with self.assertRaisesRegex(ValueError, "mislabelled answer"):
            self.check()

    def test_wrong_comparison_rank(self):
        q = next(q for q in self.questions if q.get("confusable_group")=="butterfly_vs_moth")
        q["options"][0]["option_id"] = q["answer"] = "Lepidoptera"
        q["evidence"]["answer_rank"] = "order"
        with self.assertRaisesRegex(ValueError, "comparison rank"):
            self.check()

    def test_reject_bad_rendition(self):
        self.media[0]["source_download_url"] += ".txt"
        with self.assertRaisesRegex(ValueError, "photo reference"):
            self.check()

    def test_nonadult_evidence_stays_out_of_key_and_quiz(self):
        index = {m["media_id"]: m for m in self.media}
        excluded = {"med:777826162","med:777758545","med:777266647","med:777260432",
                    "med:777392127","med:777884671","med:777956274"}
        self.assertTrue(all(not index[mid]["adult_key"] for mid in excluded))
        self.assertFalse(excluded & {mid for q in self.questions for mid in q["media_ids"]})
        self.assertNotIn("med:776108687", index)
        self.assertTrue(all(not m["adult_key"] for m in self.media if m.get("life_stage") in ("egg","nymph","larva")))

    def test_reject_wrong_trait(self):
        q = next(q for q in self.questions if q["type"] == "trait_select")
        q["answer"] = next(o["option_id"] for o in q["options"] if o["option_id"] != q["answer"])
        with self.assertRaisesRegex(ValueError, "wrong trait"):
            self.check()

    def test_missing_evidence(self):
        self.questions[0]["media_ids"] = []
        with self.assertRaisesRegex(ValueError, "question shape"):
            self.check()

    def test_taxon_lookup_never_takes_first_loose_match(self):
        class Records:
            def get_json(self, url, params):
                return {"results": [{"id":1, "name":"Apis dorsata","rank":"species","is_active":True}]}
        self.assertEqual(resolve_taxon_id(Records(), "Apis","genus"), (None,None,None))
        self.assertEqual(resolve_taxon_id(Records(), "Apis dorsata","species")[0], 1)
