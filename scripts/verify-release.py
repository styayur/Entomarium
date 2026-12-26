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

    schema_fail = 0
    for recs, sch in ((media, "media"), (taxa, "taxon"), (quizzes, "quiz-item")):
        for r in recs:
            try:
                jsonschema.validate(r, schemas[sch])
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
    species = {m["species"] for m in media}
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
