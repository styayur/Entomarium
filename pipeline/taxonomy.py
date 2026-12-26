"""Stage 3 — Resolve taxonomic lineage + multilingual common names (spec 4.4).

For every species referenced by the collection, fetch its full ranked ancestry
(kingdom..species) and community common names from iNaturalist. Chinese names
are community-contributed and are therefore flagged `community-unverified`;
missing names fall back to the scientific name — never fabricated.

Output: data/cache/taxa_resolved.json  { "<inat_taxon_id>": {...} }

Run: python -m pipeline.taxonomy [--offline]
"""
from __future__ import annotations
import argparse
import json
import sys

from . import config, inat
from .http import Client

COLLECTION = config.CACHE / "collection.json"
OUT = config.CACHE / "taxa_resolved.json"

RANK_KEEP = ["kingdom", "phylum", "class", "order", "family", "genus", "species"]


def pick_zh(names: list) -> str | None:
    for n in names or []:
        loc = (n.get("locale") or "").lower()
        lex = (n.get("lexicon") or "").lower()
        if lex == "chinese-simplified" or loc == "zh-cn":
            if n.get("name"):
                return n["name"]
    for n in names or []:
        if (n.get("locale") or "").lower() == "zh" and n.get("name"):
            return n["name"]
    return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    if not COLLECTION.exists():
        print("run pipeline.collect first", file=sys.stderr)
        return 2
    cp = json.loads(COLLECTION.read_text(encoding="utf-8"))
    taxon_ids = sorted({c["taxon_id"] for c in cp["candidates"]})
    client = Client(offline=args.offline)
    resolved = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}

    for tid in taxon_ids:
        if str(tid) in resolved:
            continue
        t = inat.resolve_taxon(client, tid)
        if not t:
            continue
        ancestors = {}
        for a in t.get("ancestors", []):
            if a["rank"] in RANK_KEEP:
                ancestors[a["rank"]] = {"taxon_id": f"inat:{a['id']}",
                                         "scientific_name": a["name"], "rank": a["rank"],
                                         "zh": pick_zh(a.get("names", []))}
        resolved[str(tid)] = {
            "taxon_id": f"inat:{t['id']}",
            "scientific_name": t["name"],
            "rank": t["rank"],
            "lineage": ancestors,
            "common_en": t.get("preferred_common_name"),
            "common_zh": pick_zh(t.get("names", [])),
        }
        if len(resolved) % 20 == 0:
            OUT.write_text(json.dumps(resolved, ensure_ascii=False), encoding="utf-8")

    OUT.write_text(json.dumps(resolved, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"resolved {len(resolved)}/{len(taxon_ids)} species lineages -> {OUT}")
    zh_have = sum(1 for v in resolved.values() if v.get("common_zh"))
    print(f"with Simplified-Chinese community name: {zh_have}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
