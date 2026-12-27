"""Offline tests using the actual release snapshot. No network or cached responses."""
import copy
import hashlib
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

    def test_source_replacement_and_withheld_locales(self):
        from pipeline.build import normalize_media
        media = intake.index(self.verified, "source_photo_id")
        self.assertNotIn("777939133", media)
        current = media["778073048"]
        self.assertEqual(current["source_record_id"], "421861422")
        self.assertEqual(current["life_stage"], "larva")
        self.assertEqual(current["review"]["approved_for"], ["index","collection"])
        h = json.loads((intake.ROOT/"quarantine.json").read_bytes())
        self.assertEqual(len(h["withheld_names"]), 6)
        released = normalize_media(self.verified, self.merged, {})
        for hold in h["withheld_names"]:
            matches = [m for m in released if m["taxon_id"] == "inat:"+hold["taxon"]]
            self.assertTrue(matches)
            self.assertTrue(all(not m.get(hold["field"]) for m in matches))
        altered = copy.deepcopy(self.proof)
        altered[778073048]["observation"] += 1
        with self.assertRaises(ValueError):
            intake.validate_replacements(h, altered, media, {"med:778073048": "larva"})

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
        history = json.loads((intake.ROOT/"quarantine.json").read_bytes())
        replacements = {r["photo"]: r["replacement"] for r in history["withdrawn"] if "replacement" in r}
        for row in filled:
            # Verify the original frozen link and the active image at the same observation.
            first = self.proof[row["photo"]]
            self.assertEqual((first["taxon"],first["observation"]), (row["taxon"],row["observation"]))
            old = records[str(replacements.get(row["photo"], row["photo"]))]
            self.assertEqual(old["source_record_id"], str(row["observation"]))
            new = records[str(row["candidate"])]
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
        received = json.loads((intake.ROOT / "biodiversity-v0.7.json").read_bytes())
        received.extend(json.loads((intake.ROOT / "naturalis.json").read_bytes()))
        self.assertEqual(jpeg, {r["photo"] for r in received if r["extension"]=="jpeg"} | {
            48830289, 225116654, 334507867, 26271164, 39195854, 192148767, 192150857,
            252508412, 295582148, 295582807, 318658862, 318658965, 341242085, 370745441,
            404085915, 404085952, 430166520, 430166554,
        })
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

    def test_expansion_collection_only_and_supported_names(self):
        batch = json.loads((intake.ROOT / "expansion-v0.4.json").read_bytes())
        exclusions = json.loads((config.DERIVED / "adult-exclusions.json").read_bytes())
        records = intake.index(self.verified, "source_photo_id")
        order_ids = json.loads((config.RELEASE_TAXA / "order_ids.json").read_bytes())
        names = json.loads((config.RELEASE_TAXA / "order-names.json").read_bytes())
        self.assertEqual(order_ids, {k: v["id"] for k, v in config.TARGET_ORDERS.items()})
        labels = {}
        for ref in names["references"]:
            self.assertTrue(ref["source"] and ref["url"].startswith("https://"))
            for name, zh in ref["names"].items():
                self.assertEqual(zh, config.TARGET_ORDERS[name]["zh"])
                labels[name] = zh
        self.assertEqual(labels.keys(), config.TARGET_ORDERS.keys())
        self.assertEqual({p["order_name"] for p in batch["pairs"]},
                         {name for ref in names["references"][:4] for name in ref["names"]})
        self.assertEqual(len({p["order_name"] for p in batch["pairs"]}), 12)
        self.assertEqual(labels["Zoraptera"], "缺翅目")
        for name in labels:
            refs = {ref["url"] for ref in names["references"] if name in ref["names"]}
            self.assertEqual(len(refs), 2 if name == "Strepsiptera" else 1)
        images = [records[str(pid)] for pair in batch["pairs"] for pid in pair["photos"]]
        self.assertEqual(len({r["media_id"] for r in images}), 24)
        self.assertEqual(len({r["source_record_id"] for r in images}), 17)
        self.assertEqual(sum(pair["same_observation"] for pair in batch["pairs"]), 7)
        self.assertEqual(sum(r["license"]["code"] == "cc0" for r in images), 8)
        for m in images:
            self.assertEqual(m["life_stage"], "adult")
            self.assertEqual(m["review"]["approved_for"], ["index", "collection"])
            self.assertIn(m["media_id"], exclusions)
        self.assertEqual(self.merged["243760"]["common_zh"], "西花蓟马")
        self.assertEqual(self.merged["126712"]["common_en"], "Eastern Dobsonfly")
        self.assertNotIn("common_zh", self.merged["126712"])
        self.assertNotIn("common_en", self.merged["1664736"])

    def test_expansion_rejects_unreviewed_use_and_changed_source(self):
        batch = json.loads((intake.ROOT / "expansion-v0.4.json").read_bytes())
        records = intake.index(self.verified, "source_photo_id")
        taxa = intake.index(intake.rows(intake.ROOT / "taxa.jsonl"), "id")
        exclusions = json.loads((config.DERIVED / "adult-exclusions.json").read_bytes())
        pid = str(batch["pairs"][0]["photos"][0])
        with self.assertRaisesRegex(ValueError, "unreviewed expansion"):
            intake.check_expansion(batch, self.proof, taxa, records, {})
        record = copy.deepcopy(records[pid])
        record["review"]["approved_for"].append("quiz")
        with self.assertRaisesRegex(ValueError, "unreviewed expansion"):
            intake.check_expansion(batch, self.proof, taxa, {**records, pid: record}, exclusions)
        for field in ("ancestor", "observation", "name", "receipt", "species", "pair"):
            changed = copy.deepcopy(batch)
            if field == "ancestor":
                changed["ancestors"][0]["nodes"][3]["is_active"] = False
            elif field == "observation":
                changed["pairs"][0]["observations"][0] += 1
            elif field == "name":
                changed["names"]["zh-CN"]["records"][0]["preferred"] = "unsupported"
            elif field == "receipt":
                changed["checks"][0]["sha256"] = "invalid"
            elif field == "species":
                changed["pairs"][0]["taxon"] = 1
            else:
                changed["pairs"].pop()
            with self.subTest(field=field), self.assertRaises(ValueError):
                intake.check_expansion(changed, self.proof, taxa, records, exclusions)

    def test_expansion_names_agree_with_frozen_catalogue(self):
        data = config.RELEASE_TAXA
        source = json.loads((data / "col-source.json").read_bytes())
        for file, digest in source["sha256"].items():
            self.assertEqual(hashlib.sha256((data / file).read_bytes()).hexdigest(), digest)
        proof = json.loads((data / "col-evidence-v0.4.json").read_bytes())
        compared = intake.index(intake.rows(data / "col-match.jsonl"), "inat")
        delta = json.loads((intake.ROOT / "expansion-v0.4.json").read_bytes())
        candidates = intake.index(proof["matches"], "inat")
        self.assertEqual(candidates.keys(), {p["taxon"] for p in delta["pairs"]})
        self.assertEqual([r["phase"] for r in proof["registry"]], ["begin", "end"])
        for receipt in proof["registry"]:
            self.assertEqual(receipt["dataset"]["doi"], source["doi"])
            self.assertEqual(receipt["dataset"]["key"], source["dataset"])
            self.assertEqual(receipt["dataset"]["citation"], source["citation"])
        checks = intake.index(proof["synonyms"], "key")
        targets = set()
        for tid, item in candidates.items():
            result, hit = item["result"], compared[tid]
            species = self.merged[str(tid)]
            self.assertEqual(item["doi"], source["doi"])
            self.assertEqual(item["query"], species["scientific_name"])
            self.assertEqual(result["usage"]["canonicalName"], item["query"])
            self.assertEqual(result["usage"], hit["target"])
            self.assertEqual((result["matchType"], result["confidence"]), ("EXACT", 100))
            self.assertEqual(result["usage"]["status"], "ACCEPTED")
            self.assertFalse(result["synonym"] or result["issues"] or hit["reasons"])
            self.assertEqual(hit["scope"], "name_and_lineage_match_only")
            for rank in intake.RANKS:
                self.assertEqual(result["ranks"][rank][1], species["lineage"][rank]["scientific_name"])
            key = result["usage"]["key"]
            targets.add(key)
            self.assertEqual(checks[key]["fetch"]["http"], 200)
            self.assertEqual(checks[key]["fetch"]["url"], source["synonyms"].format(key=key))
        self.assertEqual(targets, checks.keys())
        self.assertEqual(len(targets), len(candidates))
        aliases = json.loads((data / "col-synonyms.json").read_bytes())
        self.assertEqual(sum(len(aliases.get(k, [])) for k in targets), 55)
        self.assertFalse({a["canonical"] for group in aliases.values() for a in group}
                         & {t["name"] for t in compared.values()})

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
