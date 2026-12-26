from collections import Counter
from copy import deepcopy
from unittest import TestCase
import json
from pipeline.config import APP_ASSETS
from pipeline.practice import build_practice


def data(name):
    return json.loads((APP_ASSETS.parent / "data" / (name+".json")).read_bytes())


class PracticeTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.items = data("practice")["items"]
        cls.images = {m["media_id"]:m for m in data("media")}
        cls.atlas = data("atlas")
        cls.quiz = data("quizzes")

    def test_has_five_modes_and_held_out_observations(self):
        modes={"recognition","differential","discovery","reasoning","blind"}
        for split in ("train","test"):
            self.assertEqual({q["mode"] for q in self.items if q["split"]==split},modes)
        parts={}
        for q in self.quiz:
            for mid in q["media_ids"]:
                oid=self.images[mid]["source_record_id"]
                self.assertEqual(parts.setdefault(oid,q["split"]),q["split"])
        for q in self.items:
            for oid in q["observationIds"]:
                self.assertEqual(parts.setdefault(oid,q["split"]),q["split"])

    def test_no_guessing_from_auxiliary_feature(self):
        rules={r["order"]:r["trait_id"] for r in self.atlas["key"]}
        for q in self.items:
            self.assertEqual(q["options"].count(q["answer"]),1)
            self.assertEqual(len(set(q["options"])),len(q["options"]))
            if q["mode"] in {"reasoning","blind"}:
                self.assertEqual(q["trait"],rules[q["order"]])
            elif q["mode"]=="differential":
                self.assertEqual(set(q["mediaIds"]),set(q["options"]))
                self.assertEqual(len(set(q["observationIds"])),2)

    def test_wrong_photo_in_pair(self):
        records=deepcopy(self.images)
        records[next(iter(q["mediaIds"][0] for q in self.items if q["mode"]=="differential"))]["pair_side"]="unknown"
        with self.assertRaises(ValueError):
            build_practice(list(records.values()),self.atlas,deepcopy(self.quiz))

    def test_changed_annotation_hash(self):
        atlas=deepcopy(self.atlas)
        ids={q.get("spot") for q in self.items}
        next(s for s in atlas["hotspots"] if s["id"] in ids)["full_sha256"]="0"*64
        with self.assertRaises(ValueError):
            build_practice(list(self.images.values()),atlas,deepcopy(self.quiz))

    def test_no_unreviewed_material_or_multicount(self):
        self.assertTrue(all(v==1 for v in Counter(q["id"] for q in self.items).values()))
        for item in self.items:
            for mid in item["mediaIds"]:
                self.assertTrue(self.images[mid]["adult_key"])
                self.assertIn("quiz",self.images[mid]["review"]["approved_for"])

