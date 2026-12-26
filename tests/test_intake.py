"""Offline tests using the actual release snapshot. No network or cached responses."""
import copy
import json
import unittest

from pipeline import config, inat, intake


class IntakeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.media = intake.rows(config.DERIVED / "media.jsonl")
        cls.taxa = json.loads((config.DERIVED / "specimen.json").read_bytes())["taxa"]
        cls.verified, cls.merged = intake.apply(cls.media, cls.taxa)
        cls.proof = intake.index(intake.rows(intake.ROOT / "photos.jsonl"), "photo")

    def test_unique_observations_are_distinct_from_images(self):
        records = self.verified
        self.assertGreater(len(records), len(self.media))
        self.assertEqual(len(records), len({m["media_id"] for m in records}))
        self.assertLess(len({m["source_record_id"] for m in records}), len(records))
        self.assertEqual(len(records), len({m["integrity"]["sha256_original"] for m in records}))
        withdrawn = {q["photo"] for q in json.loads((intake.ROOT/"quarantine.json").read_bytes())["withdrawn"]}
        self.assertIn(776108687, withdrawn)
        self.assertEqual({int(m["source_photo_id"]) for m in records}, self.proof.keys() - withdrawn)
        self.assertEqual(len(records)+len(withdrawn), len(self.proof))
        for m in records:
            p = self.proof[int(m["source_photo_id"])]
            self.assertEqual(p["checked"], m["license"]["verified_at"])
            self.assertEqual(p["license"], m["license"]["code"])
            self.assertEqual(intake.credit(p), m["attribution"]["creator"])
            self.assertNotEqual(m["attribution"]["creator"], "no rights reserved")
            if p["observation_license"] not in config.ALLOWED_RELEASE_LICENSES:
                self.assertIsNone(m["sex"])
                self.assertIsNone(m["life_stage"])
                self.assertIsNone(m["annotation_source"])
            elif m["sex"] or m["life_stage"]:
                self.assertEqual(m["annotation_source"], f"{config.INAT_BASE}/observations/{p['observation']}")

    def test_disputes_and_complex_never_assert_species(self):
        records = intake.index(self.verified, "media_id")
        for mid in ("med:760325872", "med:776287871"):
            m = records[mid]
            self.assertEqual(m["taxon_id"], f"inat:{config.TARGET_ORDERS[m['order']]['id']}")
            self.assertFalse(m["species"])
            self.assertEqual(m["identification_confidence"], "order_only")
        complex_record = records["med:777270900"]
        self.assertFalse(complex_record["species"])
        self.assertEqual(complex_record["taxon_id"], "inat:61524")
        self.assertEqual(self.merged["61524"]["rank"], "complex")
        self.assertEqual(self.merged["1470430"]["rank"], "species")

    def test_multiview_is_collection_only_with_distinct_observation_ids(self):
        links = json.loads((intake.ROOT / "multiview-v0.3.json").read_bytes())
        filled = [r for r in links if r["candidate"]]
        self.assertEqual(len(links), 97)
        self.assertEqual(len(filled), 97)
        self.assertEqual(next(r["candidate"] for r in filled if r["taxon"] == 61513), 151513620)
        self.assertEqual([r["taxon"] for r in filled if r["same_observation"]], [742586])
        records = intake.index(self.verified, "source_photo_id")
        exclusions = json.loads((config.DERIVED / "adult-exclusions.json").read_bytes())
        self.assertEqual(len({r["candidate"] for r in filled}), len(filled))
        for row in filled:
            old, new = [records[str(row[k])] for k in ("photo", "candidate")]
            self.assertEqual(old["taxon_id"], new["taxon_id"])
            self.assertEqual(new["taxon_id"], f'inat:{row["taxon"]}')
            self.assertEqual(old["source_record_id"] == new["source_record_id"], row["same_observation"])
            self.assertEqual(new["review"]["approved_for"], ["index", "collection"])
            self.assertIn(new["media_id"], exclusions)
            self.assertIn(new["observation_license"], config.ALLOWED_RELEASE_LICENSES)
        link = next(r for r in filled if r["same_observation"])
        for key, value in (("same_observation", False), ("candidate_observation", 1),
                           ("candidate", link["photo"]), ("extension", "png")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                intake.check_multiview([{**link, key: value}], self.proof, records, exclusions)
        with self.assertRaisesRegex(ValueError, "unreviewed multiview"):
            intake.check_multiview([link], self.proof, records, {})

    def test_photo_urls_match_exact_host_rendition_and_verified_suffix(self):
        jpeg = {pid for pid,p in self.proof.items() if p.get("file_ext") == "jpeg"}
        self.assertEqual(jpeg, {48830289, 225116654, 334507867})
        for m in self.verified:
            pid = int(m["source_photo_id"])
            suffix = "jpeg" if pid in jpeg else "jpg"
            for key, size in (("source_original_url", "original"), ("source_download_url", "large")):
                self.assertEqual(inat.photo_extension(pid, size, m[key]), suffix)
                self.assertEqual(m[key], f"{config.INAT_PHOTO_BASE}/{pid}/{size}.{suffix}")
        square = inat.photo_size_url(48830289, "square", "jpeg")
        for bad in (square + "?id=1", square + ".jpg", square.replace("jpeg", "png"),
                    square.replace("48830289", "1"), square.replace("square", "large"),
                    square.replace("amazonaws.com", "example.org")):
            with self.subTest(url=bad), self.assertRaisesRegex(ValueError, "photo reference"):
                inat.photo_extension(48830289, "square", bad)
        for bad in ("jpg?foo", "png", "jpeg/other", ""):
            with self.subTest(ext=bad), self.assertRaises(ValueError):
                inat.photo_size_url(48830289, "large", bad)

    def test_tampered_provenance_rights_taxon_and_hash_are_rejected(self):
        for key, value in (("source_record_id", "1"), ("taxon_id", "inat:1"),
                           ("species", "wrong"), ("order", "wrong"),
                           ("source_original_url", "https://example.org/reference")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                intake.apply([{**self.media[0], key: value}] + self.media[1:], self.taxa)
        for key, field in (("license", "version"), ("license", "code"),
                           ("files", "thumb_sha256"), ("files", "full_sha256"),
                           ("integrity", "sha256_original"), ("attribution", "credit_text")):
            tampered = copy.deepcopy(self.media[0])
            tampered[key][field] = "incorrect"
            with self.subTest(field=field), self.assertRaises(ValueError):
                intake.apply([tampered] + self.media[1:], self.taxa)
        with self.assertRaises(ValueError):
            intake.apply(self.media + [self.media[0]], self.taxa)
        with self.assertRaises(ValueError):
            intake.apply(self.media[1:], self.taxa)

    def test_ambiguous_annotation_is_not_used(self):
        a = dict(controlled_attribute_id=9, controlled_value_id=11, vote_score=0, votes=[])
        self.assertEqual(intake.term({"annotations": [a]}, 9, intake.SEX), 11)
        for items in ([], [a, dict(a, controlled_value_id=10)], [dict(a, vote_score=-1)],
                      [dict(a, controlled_value_id=20)], [dict(a, votes=[{"vote_flag": False}])]):
            self.assertIsNone(intake.term({"annotations": items}, 9, intake.SEX))

    def test_credit_rejects_license_or_name_mismatch(self):
        p = next(x for x in self.proof.values() if x["license"] == "cc-by")
        for field, value in (("credit", ""), ("credit", "no rights reserved"),
                             ("observer", ""), ("license", "cc-by-nc")):
            with self.assertRaises(ValueError):
                intake.credit({**p, field: value})
