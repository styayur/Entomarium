"""Ecology regressions against the frozen account and field exercise reviews."""
import copy
import hashlib
import json
from pathlib import Path
import unittest

from pipeline import ecology


PUBLIC = Path(__file__).resolve().parents[1] / "app/public"


def read(root, name):
    return json.loads((root / (name + ".json")).read_bytes())


class EcologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = [read(ecology.DIR, k) for k in ("accounts", "review", "supplement", "field-review")]
        cls.media, cls.tree, cls.atlas = [read(PUBLIC / "data", k) for k in ("media", "taxonomy", "atlas")]

    def setUp(self):
        self.accounts, self.audit, self.field, self.review = copy.deepcopy(self.inputs)

    def test_published_accounts_are_not_image_or_tracking_claims(self):
        records=ecology.build_ecology(self.media,self.tree,self.atlas)["ontogeny"]
        cycles={row["scientific_name"]:row for row in records["cycles"]}
        for name,stages in (("Leptocorisa acuta",["egg","nymph","adult"]),
                            ("Noctua pronuba",["egg","larva","pupa","adult"]),
                            ("Aedes albopictus",["egg","larva","pupa","adult"])):
            row=cycles[name]
            self.assertEqual(row["stages"],stages)
            self.assertEqual(row["confidence"],"source_report")
            self.assertEqual(row["views"],[])
            for ref in row["sources"]:
                self.assertEqual(records["sources"][ref]["verification"],"text-reviewed")
        media={m["media_id"]:m["source_record_id"] for m in self.media}
        reserved={media[mid] for q in read(PUBLIC/"data","quizzes") if q["split"]=="test" for mid in q["media_ids"]}
        reserved.update(oid for item in read(PUBLIC/"data","practice")["items"]
                        if item["split"]=="test" for oid in item["observationIds"])
        self.assertTrue(reserved.isdisjoint(media[v["media_id"]] for row in cycles.values() for v in row["views"]))

    def validate(self):
        return ecology.validate(self.accounts, self.audit, self.field, self.review,
                                self.media, self.tree, self.atlas)

    def reject(self):
        with self.assertRaises(ValueError):
            self.validate()

    def test_review_coverage_and_identity(self):
        counts = self.validate()
        self.assertEqual(counts["ecology_species"], len({f["taxon_id"] for f in self.accounts["facts"]}))
        self.assertEqual(counts["field_modes"], 4)
        self.assertEqual(counts["field_items"], len(self.field["exercises"]))
        self.assertEqual(counts["ecology_facts"], len(self.accounts["facts"]))
        self.assertEqual(counts["relationships"], len(self.accounts["relationships"]))
        self.assertEqual(counts["habitats"], len(self.accounts["habitats"]))
        self.assertEqual(self.audit["candidate_sha256"], self.review["species_file_sha256"])
        self.assertEqual(self.audit["candidate_sha256"], self.field["species_file_sha256"])
        frozen = self.audit["evidence"]
        held = {v["index"] for v in self.audit["held"]}
        self.assertTrue(held)
        self.assertFalse(held & {v["index"] for v in frozen.values()})
        self.assertTrue(all(row["decision"] == "accept" for k in ("records", "exercises")
                            for row in self.review[k]))
        ids = [x["id"] for d, keys in ((self.accounts, ("facts", "relationships")),
                                        (self.field, ("records", "exercises")))
               for k in keys for x in d[k]]
        self.assertEqual(len(ids), len(set(ids)))
        result = ecology.build_ecology(self.media, self.tree, self.atlas)
        regional=[r for r in result['facts'] if r['id'] not in ids]
        self.assertEqual(len(regional),116)
        for row in regional:
            self.assertEqual(row['region']['en'],'Europe')
            self.assertEqual(result['evidence'][row['id']]['digest'],ecology.digest(row))
            self.assertTrue(set(row['sources']) <= {'odontraits','redlist_traits','safeguard'})
            self.assertTrue(set(row['habitats']) <= result['habitats'].keys())
        self.assertEqual(set(result["evidence"]), set(ids)|{r['id'] for r in regional})
        cycles = result["ontogeny"]["cycles"]
        self.assertEqual(result["counts"], dict(counts, life_cycles=len(cycles),ecology_sources=counts['ecology_sources']+3,
                         ecology_species=len({r['taxon_id'] for r in result['facts']}),habitats=len(result['habitats']),
                         ecology_facts=len(result['facts']),
                         stage_views=sum(len(c["views"]) for c in cycles)))
        media = copy.deepcopy(self.media)
        picked = cycles[0]["views"][0]
        next(m for m in media if m["media_id"] == picked["media_id"])["life_stage"] = None
        with self.assertRaisesRegex(ValueError, "stage evidence drift"):
            ecology.build_ecology(media, self.tree, self.atlas)
        self.assertNotIn("held", result)
        self.assertEqual(result["supplement"]["status"], "cross_checked")

    def test_species_identity_requires_the_aligned_tree_node(self):
        tid = self.accounts["facts"][0]["taxon_id"]
        self.tree = copy.deepcopy(self.tree)
        next(n for n in self.tree["nodes"] if n["id"] == tid)["status"] = "review"
        self.reject()

    def test_other_species_photo_cannot_substitute_even_after_redigest(self):
        fact = self.accounts["facts"][0]
        fact["media_id"] = next(m["media_id"] for m in self.media if m["taxon_id"] != fact["taxon_id"])
        self.audit["evidence"][fact["id"]]["digest"] = ecology.digest(fact)
        self.reject()

    def test_editorial_changes_invalidate_review(self):
        self.accounts["facts"][0]["summary"]["en"] += "?"
        self.reject()

    def test_no_self_declared_expert_signoff(self):
        self.review["expert_signoff"] = True
        self.reject()

    def test_unlinked_and_pending_claims(self):
        fact = self.accounts["facts"][0]
        proof = self.audit["evidence"][fact["id"]]
        proof["status"] = "hold"
        self.reject()
        proof["status"] = "cross_checked"
        proof["anchor"] = ""
        self.reject()
        del self.audit["evidence"][fact["id"]]
        self.reject()

    def test_evidence_url_reassignment_and_restricted_protocol(self):
        source = next(iter(self.accounts["sources"].values()))
        source["url"] = "https://example.invalid/changed"
        self.reject()
        source["url"] = "file:///unreviewed"
        self.audit["source_digest"] = ecology.digest(self.accounts["sources"])
        self.reject()

    def test_habitat_requires_a_valid_controlled_vocabulary_link(self):
        fact = next(x for x in self.accounts["facts"] if x["topic"] == "habitat")
        fact["habitats"] = ["not_in_vocabulary"]
        self.audit["evidence"][fact["id"]]["digest"] = ecology.digest(fact)
        self.reject()

    def test_inferred_range_cannot_be_presented_as_evidence(self):
        fact = next(x for x in self.accounts["facts"] if x["topic"] == "distribution")
        fact["range_status"][0]["category"] = "inferred"
        self.audit["evidence"][fact["id"]]["digest"] = ecology.digest(fact)
        self.reject()

    def test_predation_is_directional(self):
        relation = next(x for x in self.field["records"] if x.get("relationship_id") == "micromus-eriosoma")
        self.assertEqual((relation["from"]["scientific_name"], relation["to"]["scientific_name"]),
                         ("Micromus tasmaniae", "Eriosoma lanigerum"))
        relation["from"], relation["to"] = relation["to"], relation["from"]
        self.reject()

    def test_both_kinds_of_metamorphosis_keep_stage_order(self):
        cycles = {r["metamorphosis"]: r for r in self.field["records"] if r["topic"] == "life_cycle"}
        self.assertEqual(cycles["complete"]["stages"], ["egg", "larva", "pupa", "adult"])
        self.assertEqual(cycles["incomplete"]["stages"], ["egg", "nymph", "adult"])
        cycles["incomplete"]["stages"].insert(2, "pupa")
        self.reject()

    def test_ootheca_lesson_matches_the_checked_image_and_hotspot(self):
        audit = self.review["image_review"]
        game = next(g for g in self.field["exercises"] if g["id"] == "function-case")
        spot = next(s for s in self.atlas["hotspots"] if s["id"] == audit["hotspot_id"])
        image = next(m for m in self.media if m["media_id"] == game["media_id"])
        self.assertIn(spot["id"], game["hotspot_ids"])
        self.assertEqual((spot["trait_id"], spot["media_id"]), ("ootheca", image["media_id"]))
        self.assertEqual(image["media_id"], audit["media_id"])
        self.assertEqual(spot["full_sha256"], audit["full_sha256"])
        self.assertEqual(spot["full_sha256"],
                         hashlib.sha256((PUBLIC / image["files"]["full_webp"]).read_bytes()).hexdigest())
        game["media_id"] = next(m["media_id"] for m in self.media if m["media_id"] != image["media_id"])
        self.reject()

    def test_translated_choices_are_distinct(self):
        options = self.field["exercises"][0]["options"]
        options[0]["label"]["en"] = " " + options[1]["label"]["en"].upper()
        self.reject()

    def test_answer_must_be_independently_reviewed(self):
        item = self.field["exercises"][0]
        proof = next(row for row in self.review["exercises"] if row["id"] == item["id"])
        item["answer_id"] = next(c["id"] for c in item["options"] if c["id"] != item["answer_id"])
        proof["sha256"] = ecology.digest(item)
        self.audit["supplement_digest"] = ecology.digest(self.field)
        self.reject()

    def test_game_with_no_matching_source_fails(self):
        game = self.field["exercises"][0]
        game["sources"] = ["unrelated"]
        self.reject()

    def test_rejects_invalid_language_and_repeated_ids(self):
        duplicate = copy.deepcopy(self.field["records"][0])
        self.field["records"].append(duplicate)
        self.reject()
        self.field["records"].pop()
        self.field["records"][0]["limit"]["zh-CN"] = "  "
        self.reject()

    def test_held_index_cannot_be_reused_under_a_new_identifier(self):
        first = next(iter(self.audit["evidence"].values()))
        first["index"] = self.audit["held"][0]["index"]
        self.reject()

    def test_snapshot_identity_requires_all_layers_to_match(self):
        self.review["species_file_sha256"] = "0" * 64
        self.reject()

    def test_review_outcome_cannot_be_inferred_from_game_status(self):
        self.review["exercises"][0]["decision"] = "hold"
        self.reject()

    def test_untraceable_evidence_and_truthy_strings_are_rejected(self):
        self.audit["independent_agent_review"] = "false"
        self.reject()
        self.audit["independent_agent_review"] = True
        next(iter(self.accounts["sources"].values()))["evidence_urls"] = []
        self.audit["source_digest"] = ecology.digest(self.accounts["sources"])
        self.reject()

