"""Intake, independent review and regression boundaries using the actual public collection."""
import copy
from pathlib import Path
import tempfile
import unittest

from pipeline import contributions as c


def report():
    return {"schema_version": 1, "kind": "rights", "media_id": "med:777939133", "action": "withdraw",
            "source": "https://www.inaturalist.org/observations/421861422"}


class Contributions(unittest.TestCase):
    def test_scientific_snapshot_is_reviewed(self):
        self.assertTrue(c.audit()["matches"])
        lock = c.read(c.REVIEW / "corpus.lock.json")
        changed = copy.deepcopy(lock)
        changed["sha256"]["data/atlas.json"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "reviewed snapshot changed"):
            c.verify_snapshot(changed, lock)

    def test_retirement_case(self):
        impact = c.inspect(report())["impact"]
        self.assertEqual(impact["retirement"]["replacement"], 778073048)
        self.assertEqual(impact["public_references"], {})
        self.assertFalse(impact["present_files"] or impact["attributed"])
        now = c.impact("med:778073048")
        self.assertEqual(now["observation"], impact["observation"])
        self.assertEqual(now["taxon_id"], impact["taxon_id"])
        self.assertEqual(len(now["present_files"]), 2)
        self.assertTrue(now["attributed"])
        refs = c.impact("med:777984524")["public_references"]
        self.assertTrue({"data/atlas.json", "data/media.json", "data/practice.json",
                         "data/quizzes.json"} <= refs.keys())

    def test_withdrawn_reference_in_nested_exercise(self):
        ids = c.keys_for(777939133)
        doc = {"steps": [["learn:blind:spot.777939133.club"], {"media": "med:777939133"}],
               "comment": "Supersedes med:777939133.", "distinct": "med:7779391330"}
        self.assertEqual(list(c.references(doc, ids)), ["/steps/0/0", "/steps/1/media"])

    def test_rights_drift(self):
        credits = c.read(c.config.ROOT / "ATTRIBUTIONS.json")
        history = c.read(c.intake.ROOT / "quarantine.json")
        evidence = c.rows(c.intake.ROOT / "photos.jsonl")
        media = c.read(c.PUBLIC / "data/media.json")
        altered = copy.deepcopy(history)
        altered["withdrawn"] = [x for x in altered["withdrawn"] if x["photo"] != 777939133]
        with self.assertRaisesRegex(ValueError, "inventory"):
            c.active_assets(media, evidence, altered, credits)
        replacement = next(m for m in media if m["media_id"] == "med:778073048")
        for key, change in (("license", dict(replacement["license"], code="cc0")),
                            ("integrity", {"sha256_original": "0"*64}),
                            ("attribution", dict(replacement["attribution"], creator=""))):
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, "drift"):
                changed = dict(replacement, **{key: change})
                c.active_assets([changed if m is replacement else m for m in media],
                                evidence, history, credits)

    def test_strict_input(self):
        for patch in ({"schema_version": True}, {"schema_version": 2}, {"approved": True},
                      {"coordinates": []}, {"kind": "publish"}, {"action": "approve"},
                      {"source": "file:///local"}, {"source": "https://user:pw@host/"}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                c.inspect(dict(report(), **patch))
        with tempfile.TemporaryDirectory() as temp:
            raw = Path(temp) / "duplicate.json"
            raw.write_text('{"action":"credit","action":"withdraw"}', encoding="utf8")
            with self.assertRaisesRegex(ValueError, "duplicate"):
                c.submission(raw)
            raw.write_bytes(b" " * 32769)
            with self.assertRaisesRegex(ValueError, "32 KiB"):
                c.submission(raw)

    def test_unreviewed_photo_never_grants_release_permission(self):
        # A distinct observation of the same species was investigated during the 0.4 refresh.
        proposal = {"schema_version": 1, "kind": "specimen", "observation": 31224460, "photo": 48849823,
                    "taxon": "inat:56530", "scientific_name": "Acherontia atropos", "creator": "Carminda Santos",
                    "photo_license": "cc-by", "observation_license": "cc-by",
                    "source": "https://www.inaturalist.org/observations/31224460"}
        result = c.inspect(proposal)
        self.assertEqual(result["state"], "pending")
        self.assertEqual(result["collection_plan"], {"observation": 31224460, "photo": 48849823})
        self.assertNotIn("staged_sha256", result)
        for patch in ({"observation_license": "cc-by-nc"}, {"photo_license": "cc-by-sa"},
                      {"photo_license": None}, {"photo": 777939133}, {"photo": 778073048},
                      {"creator": " "}, {"observation": 1}, {"photo": True},
                      {"approved_for": ["quiz"]}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                c.inspect(dict(proposal, **patch))
        with self.assertRaisesRegex(ValueError, "staged"):
            c.inspect(proposal, c.PUBLIC)

    def test_taxonomic_conflict_is_a_pending_proposal(self):
        node = c.index(c.read(c.PUBLIC / "data/taxonomy.json")["nodes"], "id")["inat:56530"]
        proposal = {"schema_version": 1, "kind": "taxonomy", "taxon": node["id"],
                    "current_name": node["name"], "rank": node["rank"], "proposal": "Recheck parentage",
                    "authority_version": c.config.VERSION, "source": node["reference"],
                    "locator": "Ancestry", "competing_evidence": "None supplied in this test."}
        self.assertEqual(c.inspect(proposal)["state"], "pending")
        for patch in ({"current_name": "outdated"}, {"taxon": "inat:0"}, {"rank": "order"},
                      {"authority_version": ""}, {"proposal": node["name"]}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                c.inspect(dict(proposal, **patch))

    def test_annotation_requires_the_exact_image_and_both_languages(self):
        atlas = c.read(c.PUBLIC / "data/atlas.json")
        h = atlas["hotspots"][0]
        term = c.index(atlas["traits"], "id")[h["trait_id"]]
        mark = {k: h[k] for k in ("media_id", "full_sha256", "x", "y", "r")}
        mark.update({k: term[k] for k in ("name", "scope", "definition", "positive", "negative", "limit")})
        mark.update(schema_version=1, kind="morphology", locator="Existing example",
                    source=atlas["sources"][term["sources"][0]]["url"], trait_id=h["trait_id"])
        # A resubmission of an existing annotation is never counted twice.
        with self.assertRaisesRegex(ValueError, "duplicate annotation"):
            c.inspect(mark)
        for patch in ({"x": True}, {"y": 2}, {"r": .5}, {"scope": {"en": "partial"}},
                      {"negative": mark["positive"]}, {"full_sha256": "0" * 64}):
            with self.subTest(patch=patch), self.assertRaisesRegex(ValueError, "marker|fields|conflicting|stale"):
                c.inspect(dict(mark, **patch))

    def test_reviewer_cannot_approve_via_payload(self):
        case = report()
        note = {"submission_sha256": c.fingerprint(c.inspect(case)),
                "snapshot_sha256": c.fingerprint(c.snapshot()),
                "method": "independent-agent", "date": "2026-12-26", "outcome": "hold",
                "source_check": "See data/intake/v0.4-source-change.json",
                "scope_check": "Same observation, different crop.",
                "rights_check": "New photo has separate CC BY attribution.",
                "uncertainties": "Former photo no longer listed."}
        result = c.crosscheck(case, note)
        self.assertFalse(result["reviewer_identity_verified"])
        self.assertEqual(result["state"], "pending")
        for patch in ({"reviewer": "self"}, {"outcome": "approved"}, {"source_check": ""},
                      {"submission_sha256": "0" * 64}, {"snapshot_sha256": "0" * 64}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                c.crosscheck(case, dict(note, **patch))
        with self.assertRaisesRegex(ValueError, "stale review"):
            c.crosscheck(dict(case, action="credit"), note)
