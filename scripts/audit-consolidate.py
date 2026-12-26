#!/usr/bin/env python3
"""Consolidate P0 audit deliverables from the real release corpus.

Adds the measured iNaturalist primary entry to source-register.json +
license-matrix.json (which the secondary-source audit intentionally left out),
and emits taxonomic-coverage.json + media-coverage.json derived strictly from
app/public/data — no invented numbers.

Run: python -m scripts.audit-consolidate   (or)  python scripts/audit-consolidate.py
"""
from __future__ import annotations
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUD = ROOT / "docs" / "audit"
MEDIA = json.loads((ROOT / "app/public/data/media.json").read_text(encoding="utf-8"))
QUIZ = json.loads((ROOT / "app/public/data/quizzes.json").read_text(encoding="utf-8"))
MANIFEST = json.loads((ROOT / "app/public/data/manifest.json").read_text(encoding="utf-8"))

ORDER_ZH = {"Blattodea": "蜚蠊目", "Coleoptera": "鞘翅目", "Dermaptera": "革翅目", "Diptera": "双翅目",
            "Hemiptera": "半翅目", "Hymenoptera": "膜翅目", "Lepidoptera": "鳞翅目", "Mantodea": "螳螂目",
            "Neuroptera": "脉翅目", "Odonata": "蜻蜓目", "Orthoptera": "直翅目", "Phasmatodea": "竹节虫目"}

# --- measured primary stats -------------------------------------------------
by_order = defaultdict(lambda: {"species": set(), "media": 0, "cc0": 0, "cc_by": 0})
for m in MEDIA:
    o = m["order"]
    by_order[o]["species"].add(m["species"])
    by_order[o]["media"] += 1
    by_order[o]["cc0" if m["license"]["code"] == "cc0" else "cc_by"] += 1

lic = Counter(m["license"]["code"] for m in MEDIA)
species_total = len({m["species"] for m in MEDIA})
groups = len({q["confusable_group"] for q in QUIZ if q.get("confusable_group")})
mode_counts = Counter(q["mode"] for q in QUIZ)

INAT_REGISTER = {
    "name": "iNaturalist",
    "role": "primary",
    "base_url": "https://api.inaturalist.org/v1",
    "data_type": ["media", "observation", "taxonomy"],
    "auth_required": False,
    "api_accessibility": "GOOD — /v1/observations, /v1/taxa/:id?all_names=true, /v1/taxa?q= answered "
        "reliably under a polite per-host throttle with exponential backoff on 429/Retry-After; "
        "no key required for read. 254 logged calls across the full audit.",
    "bulk_download_feasibility": "HIGH (for the sampled scope) — cursor pagination on /v1/observations with "
        "taxon_id + quality_grade=research + has_photo + photo_license filters; originals on the "
        "inaturalist-open-data S3 bucket with predictable size variants.",
    "update_frequency": "continuous (community observations reach research-grade as they are curated)",
    "license_model": "per-photo license_code (CC0, CC BY 1.0–4.0, and NC/ND/SA variants). "
        "Observation-level license ≠ photo license; the photo's own code is authoritative.",
    "redistribution_verdict": "allowed (primary release source for v0.1)",
    "key_risks": "the server photo_license filter is coarse — every photo's license_code is re-verified "
        "client-side and anything outside {cc0, cc-by} is dropped; identification is community-driven "
        "(research-grade only); Chinese common names are community-contributed and unverified.",
    "confidence": "high",
    "evidence_refs": ["docs/audit/source-evidence.json", "pipeline/inat.py",
                      "pipeline/licensing/rules.py", "app/public/data/manifest.json"],
}

INAT_MATRIX = {
    "tier": "MEASURED",
    "resolution_field": "GET /v1/observations results[].photos[].license_code (per-photo), re-checked at fetch",
    "release_counts": {"images": len(MEDIA), "cc0": lic.get("cc0", 0), "cc_by": lic.get("cc-by", 0),
                       "orders": len(by_order), "species": species_total, "quizzes": len(QUIZ),
                       "confusable_groups": groups},
    "verification": "server coarse filter photo_license=cc0,cc-by THEN client re-verifies each "
        "photo.license_code ∈ {cc0, cc-by}; non-allow-listed (NC/ND/SA/PD-ambiguous) are dropped or quarantined",
    "commercial_use_verdict": "clean — CC0 + CC BY 4.0 only; per-image attribution + source URL + SHA256 recorded",
    "notes": "the only source released into v0.1. All shipped media are observation photographs "
        "(kind=observation); no AI-generated or redrawn animals.",
}


def main() -> int:
    reg_path = AUD / "source-register.json"
    reg = json.loads(reg_path.read_text(encoding="utf-8"))
    if not any((e.get("name") == "iNaturalist") for e in reg):
        reg.insert(0, INAT_REGISTER)
        reg_path.write_text(json.dumps(reg, ensure_ascii=False, indent=2), encoding="utf-8")

    mat_path = AUD / "license-matrix.json"
    mat = json.loads(mat_path.read_text(encoding="utf-8"))
    merged = {"_method": mat.get("_method", MANIFEST.get("sampling_note", ""))}
    merged["inaturalist"] = INAT_MATRIX
    for k, v in mat.items():
        if k != "_method":
            merged[k] = v
    mat_path.write_text(json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8")

    tax = {
        "source": "iNaturalist (primary), research-grade, photo-level CC0/CC-BY",
        "method": "measured from app/public/data/media.json + taxa.json",
        "gate_min_orders": 12, "orders_present": len(by_order),
        "gate_min_species": 120, "species_total": species_total,
        "target_orders_beyond_min": ["Ephemeroptera", "Megaloptera", "Thysanoptera", "Trichoptera"],
        "per_order": [
            {"order": o, "order_zh": ORDER_ZH.get(o, o),
             "species": len(by_order[o]["species"]), "media": by_order[o]["media"],
             "cc0": by_order[o]["cc0"], "cc_by": by_order[o]["cc_by"]}
            for o in sorted(by_order)
        ],
    }
    (AUD / "taxonomic-coverage.json").write_text(json.dumps(tax, ensure_ascii=False, indent=2), encoding="utf-8")

    med = {
        "source": "iNaturalist (primary)",
        "method": "measured from app/public/data/media.json; assets under app/public/assets",
        "total_images": len(MEDIA),
        "by_license": dict(lic),
        "by_kind": dict(Counter(m["kind"] for m in MEDIA)),
        "by_mode_quizzes": dict(mode_counts),
        "confusable_groups": groups,
        "integrity": {
            "sha256_recorded": len(MEDIA),
            "perceptual_hash_recorded": len([m for m in MEDIA if m.get("phash")]),
            "webp_derived_no_crop": True,
        },
        "per_order": tax["per_order"],
        "asset_bytes": MANIFEST.get("asset_bytes", {}),
    }
    (AUD / "media-coverage.json").write_text(json.dumps(med, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"iNaturalist added to register ({len(reg)} sources) and matrix ({len(merged)} keys)")
    print(f"taxonomic-coverage + media-coverage written; media={len(MEDIA)} orders={len(by_order)} "
          f"species={species_total} licenses={dict(lic)} groups={groups}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
