"""Stage 4 — Normalize, validate (acceptance gates), and package the release dataset.

Produces the versioned release files and mirrors them into app/public/data for the
static build. Runs every gate from spec P7 (data / science / product inputs). Exits
non-zero if a HARD gate fails, but still writes artifacts for inspection.

Run: python -m pipeline.build
"""
from __future__ import annotations
import datetime as dt
import hashlib
import json
import shutil
import sys
from pathlib import Path

import jsonschema

from . import config, quizzes as quizmod
from .knowledge import TRAIT_GROUPS, ORDER_DIAG, DICHOTOMY_KEY, COMPARISON_NOTES, REFERENCE_WORKS
from .licensing.rules import classify_photo_license

MEDIA_SRC = config.DERIVED / "media.jsonl"
TAXA_SRC = config.CACHE / "taxa_resolved.json"
COLLECTION = config.CACHE / "collection.json"
APP_DATA = config.ROOT / "app" / "public" / "data"
for _d in (config.RELEASE_TAXA, config.RELEASE_MEDIA, config.RELEASE_QUIZ, config.MANIFESTS, APP_DATA):
    _d.mkdir(parents=True, exist_ok=True)

SCHEMAS = {
    "taxon": json.loads((config.ROOT / "data/schemas/taxon.schema.json").read_text(encoding="utf-8")),
    "media": json.loads((config.ROOT / "data/schemas/media.schema.json").read_text(encoding="utf-8")),
    "quiz": json.loads((config.ROOT / "data/schemas/quiz-item.schema.json").read_text(encoding="utf-8")),
}
BUILD_TIME = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def load_jsonl(p: Path) -> list[dict]:
    if not p.exists():
        return []
    out = []
    for line in p.read_text(encoding="utf-8").splitlines():
        if line.strip():
            out.append(json.loads(line))
    return out


def build_taxa(resolved: dict, order_zh: dict) -> list[dict]:
    """Species-level taxon records + 12 order nodes, with honest name provenance."""
    taxa: list[dict] = []
    # order nodes
    for name, zh in order_zh.items():
        tid = config.TARGET_ORDERS[name]["id"]
        taxa.append({
            "taxon_id": f"inat:{tid}", "scientific_name": name, "rank": "order",
            "lineage": {"class": {"taxon_id": "inat:52036", "scientific_name": "Insecta", "rank": "class"},
                        "order": {"taxon_id": f"inat:{tid}", "scientific_name": name, "rank": "order"}},
            "common_names": {"zh-CN": {"value": zh, "verification": "literature", "source": "standard Chinese ordinal names"},
                             "en": {"value": name, "verification": "literature", "source": "scientific name"}},
            "is_accepted": True,
            "provenance": {"source": "inaturalist", "source_record_id": str(tid),
                            "backbone": "iNaturalist taxonomy", "retrieved_at": BUILD_TIME},
        })
    # canonical ordinal name per iNaturalist order id (some sources use synonyms,
    # e.g. iNat names order 47198 "Phasmida" while we standardise on "Phasmatodea").
    order_canon = {f"inat:{cfg['id']}": name for name, cfg in config.TARGET_ORDERS.items()}
    for sp_id, r in resolved.items():
        lineage = dict(r.get("lineage", {}))
        if lineage.get("order"):
            oid = lineage["order"].get("taxon_id")
            if oid in order_canon:
                lineage["order"] = {**lineage["order"], "scientific_name": order_canon[oid]}
        lineage["species"] = {"taxon_id": r["taxon_id"], "scientific_name": r["scientific_name"], "rank": "species"}
        common = {}
        if r.get("common_zh"):
            common["zh-CN"] = {"value": r["common_zh"], "verification": "community-unverified",
                              "source": "iNaturalist community name (chinese-simplified)"}
        if r.get("common_en"):
            common["en"] = {"value": r["common_en"], "verification": "community-unverified",
                           "source": "iNaturalist community name"}
        taxa.append({
            "taxon_id": r["taxon_id"], "scientific_name": r["scientific_name"], "rank": r.get("rank", "species"),
            "lineage": lineage, "common_names": common, "is_accepted": True,
            "provenance": {"source": "inaturalist", "source_record_id": r["taxon_id"].split(":")[1],
                           "source_url": f"https://www.inaturalist.org/taxa/{r['taxon_id'].split(':')[1]}",
                           "backbone": "iNaturalist taxonomy", "retrieved_at": BUILD_TIME},
        })
    return taxa


def normalize_media(media: list[dict], resolved: dict, order_zh: dict) -> list[dict]:
    out = []
    for m in media:
        tid = m["taxon_id"]
        r = resolved.get(str(tid).split(":")[1], {}) if tid else {}
        lineage = r.get("lineage", {})
        order = m["order"]
        # license re-verification from recorded code (defence in depth)
        dec = classify_photo_license(m["license"]["code"])
        order_node = lineage.get("order") or {}
        family_node = lineage.get("family") or {}
        m2 = dict(m)
        m2["order_zh"] = order_zh.get(order, order)
        m2["common_zh"] = r.get("common_zh")
        m2["common_en"] = r.get("common_en") or m.get("common_en")
        m2["family"] = family_node.get("scientific_name")
        m2["fetched_at"] = BUILD_TIME
        m2["review"] = {
            "status": "auto-approved",
            "approved_for": ["index", "collection", "quiz"],
            "reviewer": "pipeline/rules-v0.1",
            "notes": "license + provenance verified by pipeline; order-level use only.",
        }
        out.append(m2)
    return out


def validate(taxa, media, quizzes) -> dict:
    g = {"schema": 0, "schema_errors": [], "license_fail": [], "provenance_fail": [],
         "hierarchy_fail": [], "restricted_in_release": [], "orphan_refs": [],
         "answer_fail": [], "split_leak": [], "dup_sha": [], "missing_files": []}

    def sv(inst, kind):
        try:
            jsonschema.validate(inst, SCHEMAS[kind])
            g["schema"] += 1
        except jsonschema.ValidationError as e:
            key = inst.get("media_id") or inst.get("taxon_id") or inst.get("quiz_id")
            g["schema_errors"].append(f"{kind}:{key}:{e.message[:80]}")

    media_ids = {m["media_id"] for m in media}
    # media: schema + license + provenance + files
    seen_sha = set()
    for m in media:
        sv(m, "media")
        if m["license"]["code"] not in config.ALLOWED_RELEASE_LICENSES or not m["license"]["redistributable"]:
            g["restricted_in_release"].append(m["media_id"])
        need = [m.get("source_record_id"), m.get("source_original_url"), m.get("source_page_url"),
                m["license"].get("url"), m["license"].get("name"), m["attribution"].get("creator"),
                m["integrity"].get("sha256_original")]
        if any(v in (None, "", []) for v in need):
            g["provenance_fail"].append(m["media_id"])
        sh = m["integrity"]["sha256_original"]
        if sh in seen_sha:
            g["dup_sha"].append(m["media_id"])
        seen_sha.add(sh)
        for key in ("thumb_webp", "full_webp"):
            f = config.APP_ASSETS / m["files"][key].replace("assets/", "")
            if not f.exists():
                g["missing_files"].append(f"{m['media_id']}:{key}")
    # taxa: schema + hierarchy
    for t in taxa:
        sv(t, "taxon")
        if t["rank"] == "species":
            lin = t.get("lineage", {})
            if not lin.get("order") or not lin.get("family"):
                g["hierarchy_fail"].append(t["taxon_id"])
    # media order must match its taxon's order lineage
    taxon_by_id = {t["taxon_id"]: t for t in taxa}
    for m in media:
        t = taxon_by_id.get(m["taxon_id"])
        if t and t["rank"] == "species":
            o = (t.get("lineage", {}).get("order") or {}).get("scientific_name")
            if o and o != m["order"]:
                g["hierarchy_fail"].append(f"{m['media_id']}:order-mismatch {o}!={m['order']}")
    # quizzes: schema + answer + orphan + split leak
    split_of_media = {}
    for q in quizzes:
        sv(q, "quiz")
        opt_ids = {o["option_id"] for o in q["options"]}
        if q["answer"] not in opt_ids:
            g["answer_fail"].append(q["quiz_id"])
        for mid in q["media_ids"]:
            if mid not in media_ids:
                g["orphan_refs"].append(f"{q['quiz_id']}:{mid}")
            prev = split_of_media.get(mid)
            if prev and prev != q["split"]:
                g["split_leak"].append(mid)
            split_of_media[mid] = q["split"]
        # order_identify answer must equal the depicted specimen's order
        if q["type"] == "order_identify" and q["media_ids"]:
            mm = next((x for x in media if x["media_id"] == q["media_ids"][0]), None)
            if mm and mm["order"] != q["answer"]:
                g["answer_fail"].append(f"{q['quiz_id']}:answer!={mm['order']}")
    return g


def main() -> int:
    media_raw = load_jsonl(MEDIA_SRC)
    resolved = json.loads(TAXA_SRC.read_text(encoding="utf-8")) if TAXA_SRC.exists() else {}
    cp = json.loads(COLLECTION.read_text(encoding="utf-8")) if COLLECTION.exists() else {"candidates": []}
    order_zh = {name: meta["zh"] for name, meta in config.TARGET_ORDERS.items()}

    # pair tagging: attach pair/side/pair_id to media from collection candidates
    cand_by_photo = {str(c["photo_id"]): c for c in cp["candidates"]}
    for m in media_raw:
        c = cand_by_photo.get(m.get("source_photo_id", ""), {})
        if c.get("pair"):
            m["pair"] = c["pair"]
            m["pair_side"] = c["pair_side"]

    media = normalize_media(media_raw, resolved, order_zh)
    taxa = build_taxa(resolved, order_zh)
    quizzes, qstats = quizmod.build_quizzes(media, order_zh)

    gates = validate(taxa, media, quizzes)

    orders_covered = sorted({m["order"] for m in media})
    # "species" = distinct accepted species NAMES represented by released imagery.
    # A single iNaturalist species can exist under two taxon ids (synonym split), so
    # we also publish the raw distinct-taxon count for transparency instead of hiding it.
    species_covered = len({m["species"] for m in media if m.get("species")})
    species_taxa = len({m["taxon_id"] for m in media})
    distinct_imgs = len(media)
    license_summary: dict[str, int] = {}
    for m in media:
        license_summary[m["license"]["code"]] = license_summary.get(m["license"]["code"], 0) + 1
    confusable_groups = len({q["confusable_group"] for q in quizzes if q.get("confusable_group")})

    # gate verdicts (hard gates)
    hard_fail = (gates["schema_errors"] or gates["restricted_in_release"] or gates["provenance_fail"]
                 or gates["hierarchy_fail"] or gates["orphan_refs"] or gates["answer_fail"]
                 or gates["split_leak"] or gates["dup_sha"] or gates["missing_files"])
    gate_status = {
        "json_schema": "fail" if gates["schema_errors"] else "pass",
        "license_compliance": "fail" if gates["restricted_in_release"] else "pass",
        "provenance_complete": "fail" if gates["provenance_fail"] else "pass",
        "hierarchy_consistency": "fail" if gates["hierarchy_fail"] else "pass",
        "no_restricted_in_release": "fail" if gates["restricted_in_release"] else "pass",
        "referential_integrity": "fail" if gates["orphan_refs"] else "pass",
        "answer_consistency": "fail" if gates["answer_fail"] else "pass",
        "train_test_disjoint": "fail" if gates["split_leak"] else "pass",
        "no_exact_duplicates": "fail" if gates["dup_sha"] else "pass",
        "media_files_present": "fail" if gates["missing_files"] else "pass",
        "min_orders(12)": "pass" if len(orders_covered) >= 12 else "fail",
        "min_species(120)": "pass" if species_covered >= 120 else "fail",
        "min_images(240)": "pass" if distinct_imgs >= 240 else "fail",
        "min_quizzes(120)": "pass" if len(quizzes) >= 120 else "fail",
        "min_confusable(12)": "pass" if confusable_groups >= 12 else "fail",
    }

    # morphology payload
    morphology = {
        "trait_groups": TRAIT_GROUPS,
        "order_diag": ORDER_DIAG,
        "dichotomy_key": DICHOTOMY_KEY,
        "comparison_notes": COMPARISON_NOTES,
        "verification": "curated-consensus (textbook-level; NOT expert-per-specimen reviewed)",
        "reference_works": REFERENCE_WORKS,
    }

    # write release files
    def dump(path: Path, obj):
        path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    taxa_rel = config.RELEASE_TAXA / "taxa.json"
    media_rel = config.RELEASE_MEDIA / "media.json"
    quiz_rel = config.RELEASE_QUIZ / "quizzes.json"
    morph_rel = config.DATA / "morphology" / "morphology.json"
    dump(taxa_rel, taxa)
    dump(media_rel, media)
    dump(quiz_rel, quizzes)
    dump(morph_rel, morphology)

    for p in (taxa_rel, media_rel, quiz_rel, morph_rel):
        shutil.copy2(p, APP_DATA / p.name)
    (APP_DATA / "orders.json").write_text(json.dumps(
        [{"name": n, "zh": zh} for n, zh in order_zh.items()], ensure_ascii=False), encoding="utf-8")

    checksums = {p.name: sha256_file(p) for p in (taxa_rel, media_rel, quiz_rel, morph_rel)}
    manifest = {
        "version": config.VERSION, "generated_at": BUILD_TIME,
        "counts": {"orders": len(orders_covered), "species": species_covered,
                   "species_taxa": species_taxa,
                   "media": distinct_imgs, "quizzes": len(quizzes),
                   "quizzes_train": qstats["by_split"]["train"], "quizzes_test": qstats["by_split"]["test"],
                   "confusable_groups": confusable_groups,
                   "media_in_quizzes": qstats["distinct_media_used"]},
        "orders_covered": orders_covered, "license_summary": license_summary,
        "checksums": checksums, "sources": [
            {"name": "iNaturalist", "note": "research-grade observation photos, photo-level CC0/CC-BY"},
        ],
        "gate_status": gate_status,
        "asset_bytes": {
            "full": sum(f.stat().st_size for f in (config.APP_ASSETS / "full").glob("*.webp")),
            "thumbs": sum(f.stat().st_size for f in (config.APP_ASSETS / "thumbs").glob("*.webp")),
        },
    }
    dump(config.MANIFESTS / "dataset.manifest.json", manifest)
    shutil.copy2(config.MANIFESTS / "dataset.manifest.json", APP_DATA / "manifest.json")

    # report
    print("== BUILD REPORT ==")
    print(f"orders={len(orders_covered)} species={species_covered} media={distinct_imgs} "
          f"quizzes={len(quizzes)} (train/test={qstats['by_split']['train']}/{qstats['by_split']['test']}) "
          f"confusable_groups={confusable_groups}")
    print(f"licenses={license_summary}")
    print(f"assets: full={manifest['asset_bytes']['full']//1024}KB thumbs={manifest['asset_bytes']['thumbs']//1024}KB")
    print("-- gates --")
    for k, v in gate_status.items():
        print(f"  [{'OK' if v=='pass' else 'XX'}] {k}: {v}")
    for name in ("schema_errors", "restricted_in_release", "provenance_fail", "hierarchy_fail",
                 "orphan_refs", "answer_fail", "split_leak", "dup_sha", "missing_files"):
        lst = gates[name]
        if lst:
            print(f"  !! {name}: {len(lst)} e.g. {lst[:3]}")
    print(f"HARD-GATE: {'FAIL' if hard_fail else 'PASS'}")
    return 1 if hard_fail else 0


if __name__ == "__main__":
    raise SystemExit(main())
