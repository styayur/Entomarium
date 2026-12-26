"""Stage 1 — Discover & select compliant observation media candidates.

Scans research-grade observations per order, groups by species, keeps a bounded
number of license-compliant photos per species. Writes a resumable checkpoint
(NO image bytes downloaded here — that is the media stage).

Run: python -m pipeline.collect [--limit N] [--offline]
"""
from __future__ import annotations
import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

from . import config, inat
from .http import Client
from .licensing.rules import classify_photo_license

CHECKPOINT = config.CACHE / "collection.json"


def _empty_cp() -> dict:
    return {"by_order": {}, "candidates": [], "seen_photos": set(),
            "completed_orders": [], "stats": {}}


def load_checkpoint() -> dict:
    if CHECKPOINT.exists():
        cp = json.loads(CHECKPOINT.read_text(encoding="utf-8"))
        cp["seen_photos"] = set(cp.get("seen_photos", []))
        cp.setdefault("by_order", {})
        cp.setdefault("candidates", [])
        cp.setdefault("completed_orders", [])
        cp.setdefault("stats", {})
        return cp
    return _empty_cp()


def save_checkpoint(cp: dict) -> None:
    cp_out = dict(cp)
    cp_out["seen_photos"] = sorted(cp["seen_photos"])
    CHECKPOINT.write_text(json.dumps(cp_out, ensure_ascii=False, indent=0), encoding="utf-8")


def collect_order(client: Client, order_name: str, order_id: int, cp: dict) -> None:
    species_count: dict[str, int] = {}
    taken = 0
    for obs in inat.discover_observations(client, order_id):
        t = obs.get("taxon", {})
        if t.get("rank") != "species" or not t.get("is_active", True):
            continue
        sp_name = t.get("name")
        sp_id = t.get("id")
        if species_count.get(sp_name, 0) >= config.IMAGES_PER_SPECIES:
            continue
        new_species = sp_name not in species_count
        if new_species and len(species_count) >= config.MAX_SPECIES_PER_ORDER:
            continue
        photo = inat.best_compliant_photo(obs)
        if not photo:
            continue
        decision = classify_photo_license(photo.get("license_code"), photo.get("attribution"))
        if not decision.allowed:
            continue
        pid = photo["id"]
        if pid in cp["seen_photos"]:
            continue
        dims = photo.get("original_dimensions", {})
        cp["seen_photos"].add(pid)
        species_count[sp_name] = species_count.get(sp_name, 0) + 1
        taken += 1
        cp["candidates"].append({
            "order": order_name,
            "obs_id": obs["id"],
            "photo_id": pid,
            "taxon_id": sp_id,
            "species": sp_name,
            "common_en": t.get("preferred_common_name"),
            "family": next((a["name"] for a in _ancestors(obs) if a["rank"] == "family"), None),
            "license_code": decision.code,
            "attribution": photo.get("attribution"),
            "orig_w": dims.get("width"),
            "orig_h": dims.get("height"),
            "obs_url": f"https://www.inaturalist.org/observations/{obs['id']}",
            "observed_captive": obs.get("captive_flag", False),
        })
        if len(species_count) >= config.MAX_SPECIES_PER_ORDER and taken >= config.MAX_SPECIES_PER_ORDER * config.IMAGES_PER_SPECIES:
            break
    cp["by_order"][order_name] = {"species": len(species_count), "images": taken}
    cp["completed_orders"].append(order_name)


def _ancestors(obs: dict) -> list:
    """observation.taxon may not embed ancestors; return [] so family is resolved
    later via the taxonomy stage (single source of truth for lineage)."""
    return obs.get("taxon", {}).get("ancestors", []) or []


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0, help="max orders (0=all)")
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--reset", action="store_true")
    args = ap.parse_args()

    cp = load_checkpoint()
    if args.reset:
        cp = _empty_cp()
    done = set(cp["completed_orders"])
    client = Client(offline=args.offline)

    orders = list(config.TARGET_ORDERS.items())
    if args.limit:
        orders = orders[:args.limit]

    for name, meta in orders:
        if name in done:
            print(f"[skip] {name} already collected")
            continue
        print(f"[collect] {name} (taxon {meta['id']}) ...", flush=True)
        try:
            collect_order(client, name, meta["id"], cp)
        except Exception as e:
            print(f"  [error] {name}: {e}", file=sys.stderr)
        save_checkpoint(cp)
        b = cp["by_order"].get(name, {})
        print(f"  -> species={b.get('species')} images={b.get('images')} "
              f"(total candidates={len(cp['candidates'])}, http_calls={client.calls})", flush=True)

    species_total = len({c['species'] for c in cp['candidates']})
    print(f"\n== collection summary ==")
    print(f"orders done: {len(cp['completed_orders'])} / {len(config.TARGET_ORDERS)}")
    print(f"distinct species: {species_total}")
    print(f"candidate images: {len(cp['candidates'])}")
    print(f"checkpoint: {CHECKPOINT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
