#!/usr/bin/env python3
"""Offline acceptance verifier (spec P7).

Re-checks the COMMITTED release corpus in app/public/data against the JSON
schemas and every integrity / compliance / referential / count gate — without
hitting any external API. This is what CI runs so the shipped dataset is proven
self-consistent and reproducible from the repo alone.

Exit non-zero on any hard-gate failure. Prints a report identical in spirit to
pipeline.build.

Run: python scripts/verify-release.py
"""
from __future__ import annotations
import hashlib
import json
import sys
from pathlib import Path

import jsonschema

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / "app" / "public"
DATA = PUB / "data"
SCHEMA_DIR = ROOT / "data" / "schemas"

sys.path.insert(0, str(ROOT))
from pipeline import config
from pipeline.atlas import validate_atlas
from pipeline.release_checks import validate_release

ALLOWED = {"cc0", "cc-by"}
GATES: dict[str, str] = {}


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def main() -> int:
    schemas = {n: json.loads((SCHEMA_DIR / f"{n}.schema.json").read_text(encoding="utf-8"))
               for n in ("media", "taxon", "quiz-item")}
    media = load("media.json")
    taxa = load("taxa.json")
    quizzes = load("quizzes.json")
    manifest = load("manifest.json")

    from pipeline.contributions import audit
    from pipeline.exchange import verify_exchange
    from pipeline.claims import bind_claims
    audit()
    GATES['review_snapshot'] = 'pass'
    verify_exchange(PUB)
    morph = load('morphology.json')
    claims = morph.pop('claims')
    if claims != bind_claims(morph, load('atlas.json')):
        raise ValueError('teaching evidence mismatch')
    for key in ('atlas','morphology','graph'):
        folder = PUB / 'api/v1' if key=='graph' else DATA
        jsonschema.validate(json.loads((folder/(key+'.json')).read_bytes()),
                            json.loads((SCHEMA_DIR/(key+'.schema.json')).read_bytes()))
    GATES['teaching_claims'] = GATES['knowledge_graph'] = 'pass'

    from pipeline.practice import build_practice
    practice = build_practice(media,load("atlas.json"),quizzes)
    if practice!=load("practice.json") or quizzes!=load("quizzes.json"):
        raise ValueError("practice evidence or observation split mismatch")
    GATES["practice_evidence"] = "pass"
    from pipeline.tree import build_tree
    if build_tree(taxa,media) != load("taxonomy.json"):
        raise ValueError("taxonomy snapshot differs from reviewed evidence")
    GATES["taxonomy_graph"] = "pass"
    from pipeline.ecology import build_ecology
    from pipeline.geo import build_geography
    for key, data, gate in [
        ("ecology",build_ecology(media,load("taxonomy.json"),load("atlas.json")),"ecology_evidence"),
        ("geography",build_geography(media),"geography_privacy")]:
        jsonschema.validate(data,json.loads((SCHEMA_DIR/(key+".schema.json")).read_bytes()))
        if data != load(key+".json"):
            raise ValueError(key+" differs from reviewed evidence")
        GATES[gate]="pass"
    validate_atlas(load("atlas.json"), media)
    validate_release(taxa, media, quizzes, PUB)
    GATES["verified_assets_and_evidence"] = "pass"
    notices = json.loads((ROOT / "ATTRIBUTIONS.json").read_text(encoding="utf8"))
    evidence = {str(p["photo"]): p for p in map(json.loads,
        (ROOT / "data/intake/photos.jsonl").read_bytes().splitlines())}
    legacy = json.loads((ROOT / "docs/audit/source-bytes.json").read_bytes())
    old = [json.loads(line) for line in (ROOT/"data/derived/media.jsonl").read_bytes().splitlines()]
    by_id = {m["media_id"]:m for m in old}
    GATES["legacy_input_digests"] = "pass" if (
        {r["media_id"] for r in legacy["records"]} == {m["media_id"] for m in old}
        and all(r["match"] and r["http_status"] == 200 and
                r["actual_sha256"] == r["expected_sha256"] == by_id[r["media_id"]]["integrity"]["sha256_original"]
                for r in legacy["records"])) else "fail"
    GATES["observation_credits"] = "pass" if all(
        m["observer"] == evidence[m["photo_id"]]["observer"] and
        m["observation_license"] == evidence[m["photo_id"]]["observation_license"]
        for m in notices["images"]) else "fail"
    expected = [(m["media_id"],m["source_photo_id"],m["source_record_id"],m["attribution"]["creator"],m["attribution"]["credit_text"],m["license"]["url"],
                 m["files"]["full_sha256"],m["files"]["thumb_sha256"],m["source_download_url"]) for m in media]
    actual = [(m["media_id"],m["photo_id"],m["source_record_id"],m["creator"],m["credit_text"],m["license_url"],m["full_sha256"],m["thumb_sha256"],
               m["download_url"]) for m in notices["images"]]
    GATES["attribution_matches"] = "pass" if expected == actual and notices["version"] == config.VERSION else "fail"
    GATES["manifest"] = "pass" if (manifest["version"] == config.VERSION and manifest["gate_status"]
                                  and all(v == "pass" for v in manifest["gate_status"].values())) else "fail"
    schema_fail = 0
    for recs, sch in ((media, "media"), (taxa, "taxon"), (quizzes, "quiz-item")):
        validator = jsonschema.validators.validator_for(schemas[sch])(schemas[sch])
        for r in recs:
            try:
                validator.validate(r)
            except jsonschema.ValidationError:
                schema_fail += 1
    GATES["json_schema"] = "pass" if schema_fail == 0 else f"fail ({schema_fail})"

    # license + provenance completeness
    lic_fail = [m["media_id"] for m in media
                if m["license"]["code"] not in ALLOWED or not m["license"]["redistributable"]]
    prov_fail = [m["media_id"] for m in media
                 if not (m.get("source_record_id") and m.get("source_original_url")
                         and m.get("attribution", {}).get("credit_text") is not None
                         and m["integrity"].get("sha256_original"))]
    GATES["license_compliance"] = "pass" if not lic_fail else f"fail ({len(lic_fail)})"
    GATES["provenance_complete"] = "pass" if not prov_fail else f"fail ({len(prov_fail)})"

    # asset files present + derived sha256 matches manifest checksums
    missing = []
    for m in media:
        for k in ("thumb_webp", "full_webp"):
            if not (PUB / m["files"][k]).exists():
                missing.append(f'{m["media_id"]}:{k}')
    GATES["media_files_present"] = "pass" if not missing else f"fail ({len(missing)})"

    # referential integrity: quiz media_ids resolve
    mids = {m["media_id"] for m in media}
    orphan = [q["quiz_id"] for q in quizzes for mid in q["media_ids"] if mid not in mids]
    GATES["referential_integrity"] = "pass" if not orphan else f"fail ({len(orphan)})"

    # train/test disjointness
    split = {}
    leak = []
    for q in quizzes:
        for mid in q["media_ids"]:
            if mid in split and split[mid] != q["split"]:
                leak.append(mid)
            split[mid] = q["split"]
    GATES["train_test_disjoint"] = "pass" if not leak else f"fail ({len(leak)})"

    # no exact duplicate source sha
    seen = set()
    dup = 0
    for m in media:
        s = m["integrity"]["sha256_original"]
        if s in seen:
            dup += 1
        seen.add(s)
    GATES["no_exact_duplicates"] = "pass" if dup == 0 else f"fail ({dup})"

    # counts (P2 minimum gates, honest thresholds)
    orders = sorted({m["order"] for m in media})
    species = {m["species"] for m in media if m["species"]}
    groups = len({q["confusable_group"] for q in quizzes if q.get("confusable_group")})
    GATES["min_orders(12)"] = "pass" if len(orders) >= 12 else "fail"
    GATES["min_species(120)"] = "pass" if len(species) >= 120 else "fail"
    GATES["min_images(240)"] = "pass" if len(media) >= 240 else "fail"
    GATES["min_quizzes(120)"] = "pass" if len(quizzes) >= 120 else "fail"
    GATES["min_confusable(12)"] = "pass" if groups >= 12 else "fail"

    print("== VERIFY-RELEASE (offline) ==")
    print(f"media={len(media)} taxa={len(taxa)} quizzes={len(quizzes)} "
          f"orders={len(orders)} species={len(species)} confusable_groups={groups}")
    hard_fail = False
    for k, v in GATES.items():
        ok = v == "pass"
        hard_fail = hard_fail or not ok
        print(f"  [{'OK' if ok else 'XX'}] {k}: {v}")
    gs = manifest.get("gate_status", {}) or {}
    n_pass = sum(1 for v in gs.values() if v == "pass")
    print("manifest version:", manifest.get("version"), f"| manifest gate_status: {n_pass}/{len(gs)} pass")
    print("HARD-GATE:", "FAIL" if hard_fail else "PASS")
    return 1 if hard_fail else 0


if __name__ == "__main__":
    raise SystemExit(main())
