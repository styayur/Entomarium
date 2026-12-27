"""Graph integration checks over the actual release tables and their joins."""
from __future__ import annotations

from collections import Counter
from copy import deepcopy
import json
from pathlib import Path
import unittest

from jsonschema import Draft202012Validator

from pipeline.graph import (apply_delta, build_graph, graph_delta, migrate_v0,
                            validate_graph)


ROOT = Path(__file__).resolve().parents[1]


class GraphTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        files = ROOT / "app/public/data"
        names = "media taxa orders taxonomy atlas morphology quizzes practice geography ecology"
        cls.data = {n: json.loads((files / (n + ".json")).read_bytes()) for n in names.split()}
        cls.version = json.loads((files / "manifest.json").read_bytes())["version"]
        cls.graph = build_graph(cls.data, cls.version)
        cls.nodes = {n["id"]: n for n in cls.graph["nodes"]}
        cls.edges = {(e["source"], e["relation"], e["target"]) for e in cls.graph["edges"]}

    def test_schema_and_actual_entity_coverage(self):
        schema = json.loads((ROOT / "data/schemas/graph.schema.json").read_bytes())
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema)
        validator.validate(self.graph)
        self.assertFalse(validator.is_valid(dict(self.graph, schema_version=2)))
        d, eco = self.data, self.data["ecology"]
        counts = Counter(node["kind"] for node in self.nodes.values())
        self.assertEqual(set(counts), {"Taxon", "Specimen", "Media", "Morphology", "DiagnosticRule",
                         "Habitat", "Ecology", "Observation", "ConfusionGroup", "LearningItem",
                         "Evidence", "License"})
        self.assertEqual(counts["Observation"], len({m["source_record_id"] for m in d["media"]}))
        self.assertEqual(counts["Specimen"], counts["Observation"])
        self.assertEqual(counts["Media"], len(d["media"]))
        self.assertEqual(counts["Taxon"], len(d["taxonomy"]["nodes"]))
        self.assertEqual(counts["Morphology"], len(d["atlas"]["traits"]))
        self.assertEqual(counts["DiagnosticRule"], len(d["atlas"]["key"]) + len(d["taxonomy"]["families"]))
        self.assertEqual(counts["Habitat"], len(eco["habitats"]))
        self.assertEqual(counts["Ecology"], len(eco["facts"]) + len(eco["relationships"])
                         + len(eco["supplement"]["records"]))
        self.assertEqual(counts["ConfusionGroup"], len(d["morphology"]["pairs"]))
        # Every source ID gets a link. Legacy quizzes can overlap with newer exercises.
        self.assertEqual(counts["LearningItem"], len(d["quizzes"]) + len(d["practice"]["items"])
                         + len(eco["supplement"]["exercises"]))
        self.assertEqual(len(self.nodes), len(self.graph["nodes"]))
        self.assertEqual(len(self.edges), len(self.graph["edges"]))

    def test_competing_phylogenies_are_complete_and_do_not_change_taxonomic_parentage(self):
        model = self.data["taxonomy"]["phylogeny"]
        self.assertEqual(len(model["hypotheses"]), 3)
        for child in ("Pterygota", "Coleoptera", "UnknownOrder"):
            data = deepcopy(self.data)
            data["taxonomy"]["phylogeny"]["hypotheses"][1]["children"][0] = child
            with self.assertRaises(ValueError):
                build_graph(data, self.version)
        for row in model["nodes"]:
            key = "evidence:clade:"+row["id"]
            self.assertTrue(any(a == key and rel == "cites" for a,rel,_ in self.edges))
            self.assertFalse(any(a == key and rel == "parent" for a,rel,_ in self.edges))

    def test_observation_and_photo_rights_remain_separate(self):
        geo = {str(o["observation"]): o for o in self.data["geography"]["observations"]}
        licenses = {a: b for a, r, b in self.edges if r == "licensed_under"}
        for m in self.data["media"]:
            mid = m["media_id"]
            oid = m["source_record_id"]
            sid, obs = "specimen:" + oid, "obs:" + oid
            self.assertIn((mid, "depicts", sid), self.edges)
            self.assertIn((sid, "observed_in", obs), self.edges)
            self.assertIn((sid, "classified_as", m["taxon_id"]), self.edges)
            self.assertEqual(self.nodes[sid]["confidence"], m["identification_confidence"])
            self.assertEqual(self.nodes[licenses[mid]]["url"], m["license"]["url"])
            if oid in geo:
                self.assertEqual(licenses[obs], "license:" + geo[oid]["license"])
            else:
                self.assertNotIn(obs, licenses)
                self.assertEqual(self.nodes[obs]["confidence"], "source_only")

    def test_visible_evidence_and_ecology_round_trip(self):
        for mark in self.data["atlas"]["hotspots"]:
            self.assertIn((mark["media_id"], "annotated_by", mark["id"]), self.edges)
            self.assertIn((mark["id"], "shows", "trait:" + mark["trait_id"]), self.edges)
        eco = self.data["ecology"]
        for row in eco["facts"]:
            key = row["id"]
            self.assertIn((key, "about", row["taxon_id"]), self.edges)
            self.assertIn((key, "cites", "evidence:account:" + key), self.edges)
            self.assertEqual(self.nodes[key]["digest"], eco["evidence"][key]["digest"])
            for code in row["sources"]:
                ref = "evidence:eco:" + code
                self.assertIn((key, "cites", ref), self.edges)
                self.assertEqual(self.nodes[ref]["url"], eco["sources"][code]["url"])
        for row in eco["relationships"]:
            key = "relation:" + row["id"]
            self.assertIn((key, "about", row["from"]["taxon_id"]), self.edges)
            self.assertIn((key, "counterpart", row["to"]["taxon_id"]), self.edges)
        for q in eco["supplement"]["exercises"]:
            for code in q["record_ids"]:
                self.assertIn(("fieldquiz:" + q["id"], "uses_account", "field:" + code), self.edges)

    def test_bibliographic_scope_and_optional_statement_audit(self):
        # The textbook subject connects even a trait with no marked photo.
        self.assertIn(("trait:brush_legs", "cites", "evidence:atlas:nymph03"), self.edges)
        self.assertIn(("evidence:atlas:nymph03", "about", "inat:47922"), self.edges)
        flat = deepcopy(self.data)
        claims = flat["morphology"].pop("claims", [])
        legacy = migrate_v0(flat, "0.5.0")
        self.assertFalse(any(n["id"].startswith("claim.") for n in legacy["nodes"]))
        self.assertEqual(len(claims), sum(k.startswith("claim.") for k in self.nodes))
        for row in claims:
            key = row["id"]
            self.assertEqual(self.nodes[key]["confidence"], "teaching")
            if row["kind"] in ("order_feature", "order_caveat"):
                self.assertIn(("evidence:diagnosis:" + row["order"], "cites", key), self.edges)
            for source in row["sources"]:
                ref = "evidence:publication:" + source["id"]
                self.assertIn((key, "cites", ref), self.edges)
                self.assertEqual(self.nodes[ref]["url"], source["url"])
            for trait in row["trait_ids"]:
                self.assertIn((key, "uses_trait", "trait:" + trait), self.edges)
        if claims:
            altered = deepcopy(self.data)
            altered["morphology"]["claims"][0]["sha256"] = "0" * 64
            with self.assertRaisesRegex(ValueError, "changed teaching statement"):
                build_graph(altered, self.version)
            self.assertEqual(apply_delta(legacy, graph_delta(legacy, self.graph)), self.graph)

    def test_flat_archive_migration_and_input_order(self):
        snapshot = deepcopy(self.data)
        snapshot["manifest"] = {"version": self.version}
        snapshot["media"].reverse()
        snapshot["taxonomy"]["nodes"].reverse()
        snapshot["atlas"]["hotspots"].reverse()
        snapshot["ecology"]["facts"].reverse()
        self.assertEqual(migrate_v0(snapshot, self.version), self.graph)
        with self.assertRaisesRegex(ValueError, "graphless"):
            migrate_v0(dict(snapshot, graph=self.graph), self.version)
        snapshot["manifest"]["version"] = "0.0.0"
        with self.assertRaisesRegex(ValueError, "graphless"):
            migrate_v0(snapshot, self.version)
        snapshot["taxonomy"]["schema_version"] = 99
        with self.assertRaisesRegex(ValueError, "unknown taxonomy"):
            build_graph(snapshot, self.version)

    def test_tombstone_delta_and_exact_rollback(self):
        changed = deepcopy(self.data)
        item = changed["practice"]["items"].pop()
        after = build_graph(changed, "1.0.0")
        delta = graph_delta(self.graph, after)
        self.assertEqual(delta["remove_nodes"], [item["id"]])
        self.assertFalse(delta["upsert_nodes"])
        self.assertTrue(delta["remove_edges"])
        self.assertEqual(apply_delta(self.graph, delta), after)
        self.assertEqual(apply_delta(after, graph_delta(after, self.graph)), self.graph)
        with self.assertRaisesRegex(ValueError, "base mismatch"):
            apply_delta(after, delta)
        with self.assertRaisesRegex(ValueError, "delta target"):
            apply_delta(self.graph, dict(delta, sha256="0"*64))
        with self.assertRaises(ValueError):
            apply_delta(self.graph, dict(delta, remove_edges=[]))
        self.assertIn(item["id"], self.nodes)

    def test_dangling_wrong_type_cycle_and_duplicate(self):
        def reject(edge):
            rows = [*self.graph["edges"], edge]
            rows.sort(key=lambda x: (x["source"], x["relation"], x["target"]))
            with self.assertRaises(ValueError):
                validate_graph(dict(self.graph, edges=rows))

        mid = self.data["media"][0]["media_id"]
        reject(dict(source=mid, relation="depicts", target="specimen:missing"))
        reject(dict(source=mid, relation="depicts", target="license:cc0"))
        reject(self.graph["edges"][0])
        child = next(a for a, r, b in self.edges if r == "parent" and b == "inat:47158")
        reject(dict(source="inat:47158", relation="parent", target=child))
        with self.assertRaises(ValueError):
            validate_graph(dict(self.graph, nodes=self.graph["nodes"] * 2))
        with self.assertRaises(ValueError):
            validate_graph(dict(self.graph, schema_version=True))

    def test_missing_licence_or_scientific_evidence_blocks_release(self):
        for relation in ("licensed_under", "cites", "shows", "observed_in"):
            with self.subTest(relation=relation):
                rows = [e for e in self.graph["edges"] if e["relation"] != relation]
                with self.assertRaises(ValueError):
                    validate_graph(dict(self.graph, edges=rows))
        damaged = deepcopy(self.data)
        damaged["media"][0]["license"]["code"] = "cc-by-nc"
        with self.assertRaisesRegex(ValueError, "rights"):
            build_graph(damaged, self.version)
        damaged = deepcopy(self.data)
        damaged["geography"]["observations"][0]["taxon_id"] = "inat:47158"
        with self.assertRaisesRegex(ValueError, "geography"):
            build_graph(damaged, self.version)

    def test_unsupported_or_modified_claims_are_rejected(self):
        def reject(change):
            altered = deepcopy(self.data)
            change(altered)
            with self.assertRaises(ValueError):
                build_graph(altered, self.version)

        reject(lambda d: d["media"][0].update(identification_confidence="order_only"))
        reject(lambda d: d["atlas"]["hotspots"][0].update(full_sha256="0"*64))
        reject(lambda d: d["practice"]["items"][0].update(observationIds=["0"]))
        reject(lambda d: d["practice"]["pairs"][0]["left"].update(image_sha256="0"*64))
        reject(lambda d: d["ecology"]["facts"][0]["summary"].update(en="Unsupported claim"))
        reject(lambda d: next(iter(d["ecology"]["evidence"].values())).update(status="hold"))
        reject(lambda d: d["ecology"]["supplement"].update(status="candidate"))
        reject(lambda d: d["ecology"]["supplement"]["exercises"][0].update(answer_id="unknown"))
        reject(lambda d: d["ecology"]["relationships"][0]["from"].update(taxon_id="inat:47158"))
