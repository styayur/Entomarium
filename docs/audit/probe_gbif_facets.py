import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"
KEYS = {"Coleoptera": "1470", "Lepidoptera": "797", "Hymenoptera": "1457", "Diptera": "811",
        "Hemiptera": "809", "Orthoptera": "1458", "Odonata": "789", "Blattodea": "800",
        "Mantodea": "788", "Thysanoptera": "1228", "Trichoptera": "1003", "Ephemeroptera": "1225"}
out = {}

# A) LICENSE facet per order (dataset-level occurrence licenses; MEASURED via GBIF facet)
rows = []
for nm, tk in KEYS.items():
    r = get(S, f"license_facet_{nm}", f"{B}/occurrence/search",
            params={"limit": "0", "facet": "license", "taxonKey": tk})
    j = r.get("json") or {}
    fac = None
    for f in (j.get("facets") or []):
        if str(f.get("field", "")).upper() == "LICENSE":
            fac = f
    counts = {c.get("name"): c.get("count") for c in ((fac or {}).get("counts") or [])}
    total = j.get("count")
    nc = counts.get("CC_BY_NC_4_0", 0) + counts.get("CC_BY_NC_3_0", 0) + counts.get("CC_BY_NC", 0)
    nd = counts.get("CC_BY_ND_4_0", 0) + counts.get("CC_BY_NC_ND_4_0", 0)
    rows.append({"order": nm, "usageKey": tk, "total_occurrences": total,
                 "facet_sum": sum(counts.values()), "licenses": counts,
                 "nc_total": nc, "nd_total": nd,
                 "cc_by_only": counts.get("CC_BY_4_0", 0), "cc0": counts.get("CC0_1_0", 0)})
    print(f"{nm:14s} total={total:>11,} facetsum={sum(counts.values()):>11,} "
          f"CC0={counts.get('CC0_1_0',0):>10,} CC_BY={counts.get('CC_BY_4_0',0):>11,} NC={nc:>11,}")
out["order_license_facets"] = rows

# B) same facet for the whole class Insecta (216)
r = get(S, "license_facet_Insecta", f"{B}/occurrence/search",
        params={"limit": "0", "facet": "license", "taxonKey": "216"})
j = r.get("json") or {}
fac = next((f for f in (j.get("facets") or []) if str(f.get("field", "")).upper() == "LICENSE"), {})
out["insecta_license_facet"] = {"status": r["http_status"], "total": j.get("count"),
                                "counts": {c.get("name"): c.get("count") for c in (fac.get("counts") or [])}}
print("INSECTA total:", j.get("count"), "licenses:", out["insecta_license_facet"]["counts"])

json.dump(out, open("docs/audit/evidence/gbif-license-facets.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE gbif-license-facets.json")
