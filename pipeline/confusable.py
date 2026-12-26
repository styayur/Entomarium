"""Stage 1b — Targeted collection for the 6 confusable comparison pairs (spec 7.3).

Resolves each side's taxon query, fetches research-grade compliant photos, and
appends candidates (tagged with pair/side) to the same collection checkpoint so
the media stage picks them up. Guarantees real, order-distinct material for each
pair instead of hoping the general sample contains it.

Run: python -m pipeline.confusable [--offline]
"""
from __future__ import annotations
import argparse
import json
import sys

from . import config, inat
from .http import Client
from .licensing.rules import classify_photo_license
from .collect import CHECKPOINT, load_checkpoint, save_checkpoint

IMAGES_PER_SIDE = 2


def resolve_taxon_id(client: Client, name: str, rank: str | None = None) -> tuple[int | None, str | None, str | None]:
    """Search taxa by scientific name; prefer an exact active name match at any rank."""
    params = {"q": name, "limit": 10, "is_active": "true"}
    if rank:
        params["rank"] = rank
    data = client.get_json(f"{config.INAT_BASE}/taxa", params=params)
    results = data.get("results", [])
    exact = next((t for t in results if t.get("name", "").lower() == name.lower()), None)
    best = exact or (results[0] if results else None)
    if not best:
        # retry without rank constraint
        data = client.get_json(f"{config.INAT_BASE}/taxa", params={"q": name, "limit": 10})
        results = data.get("results", [])
        best = next((t for t in results if t.get("name", "").lower() == name.lower()), (results[0] if results else None))
    if not best:
        return None, None, None
    return best["id"], best.get("name"), best.get("preferred_common_name")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    cp = load_checkpoint() if CHECKPOINT.exists() else {"candidates": [], "seen_photos": set(), "by_order": {}, "completed_orders": [], "stats": {}}
    if isinstance(cp["seen_photos"], list):
        cp["seen_photos"] = set(cp["seen_photos"])
    client = Client(offline=args.offline)
    # count already-collected candidates per (pair, side) so a re-run only fetches
    # newly added pairs (respects source rate limits, keeps the stage idempotent).
    have: dict[tuple[str, str], int] = {}
    for c in cp["candidates"]:
        if c.get("pair"):
            have[(c["pair"], c.get("pair_side", ""))] = have.get((c["pair"], c.get("pair_side", "")), 0) + 1
    added = 0
    for pair in config.CONFUSABLE_PAIRS:
        for side in ("left", "right"):
            if have.get((pair["id"], side), 0) >= IMAGES_PER_SIDE:
                print(f"  {pair['id']}/{side}: already have {have[(pair['id'], side)]}, skip", flush=True)
                continue
            spec = pair[side]
            tid, tname, tcommon = resolve_taxon_id(client, spec["name"], spec.get("rank"))
            if not tid:
                print(f"  [miss] {pair['id']}/{side}: could not resolve '{spec['name']}'", file=sys.stderr)
                continue
            params = {"taxon_id": tid, "quality_grade": "research", "has_photo": "true",
                      "photo_license": "cc0,cc-by", "order_by": "quality_grade", "order": "desc"}
            got = 0
            for obs in client.get_paged(f"{config.INAT_BASE}/observations", params,
                                        page_size=30, max_pages=2):
                if got >= IMAGES_PER_SIDE:
                    break
                t = obs.get("taxon", {})
                photo = inat.best_compliant_photo(obs)
                if not photo or photo["id"] in cp["seen_photos"]:
                    continue
                dec = classify_photo_license(photo.get("license_code"))
                if not dec.allowed:
                    continue
                dims = photo.get("original_dimensions", {})
                cp["seen_photos"].add(photo["id"])
                cp["candidates"].append({
                    "order": t.get("iconic_taxon_name") and spec["order"] or spec["order"],
                    "obs_id": obs["id"], "photo_id": photo["id"], "taxon_id": t.get("id"),
                    "species": t.get("name"), "common_en": t.get("preferred_common_name"),
                    "license_code": dec.code, "attribution": photo.get("attribution"),
                    "orig_w": dims.get("width"), "orig_h": dims.get("height"),
                    "obs_url": f"https://www.inaturalist.org/observations/{obs['id']}",
                    "observed_captive": obs.get("captive_flag", False),
                    "pair": pair["id"], "pair_side": side, "pair_taxon_name": tname,
                })
                got += 1
                added += 1
            print(f"  {pair['id']}/{side} <- {tname} ({tcommon}) : {got} imgs", flush=True)
    cp["confusable_done"] = True
    save_checkpoint(cp)
    print(f"\n== confusable stage == added {added}; total candidates {len(cp['candidates'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
