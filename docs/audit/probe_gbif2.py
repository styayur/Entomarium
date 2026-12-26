import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"
out = {}

# Step 1: resolve each order to its BACKBONE usageKey via /species/match (authoritative)
ORDERS = ["Coleoptera", "Lepidoptera", "Hymenoptera", "Diptera", "Hemiptera", "Orthoptera",
          "Odonata", "Blattodea", "Mantodea", "Thysanoptera", "Trichoptera", "Ephemeroptera"]
keys = {}
for nm in ORDERS:
    m = get(S, f"match_{nm}", f"{B}/species/match", params={"name": nm, "rank": "ORDER"})
    j = m.get("json") or {}
    dt = (j.get("data") or j)  # GBIF returns usageKey at top level for /species/match
    print(f"MATCH {nm}: status={m['http_status']} usageKey={dt.get('usageKey')} "
          f"accepted={dt.get('acceptedUsageKey')} conf={j.get('confidence')} "
          f"status={dt.get('taxonomicStatus')} matchType={j.get('matchType')}")
    if dt.get("usageKey"):
        keys[nm] = {"usageKey": dt["usageKey"], "matchType": j.get("matchType"),
                    "confidence": j.get("confidence"), "score": j.get("score")}
print("resolved:", len(keys), "/", len(ORDERS))
out["matches"] = keys

# Step 2: verify a resolved key is really that order and in the backbone
if keys:
    probe_name = list(keys)[0]
    k = keys[probe_name]["usageKey"]
    v = get(S, f"verify_{probe_name}", f"{B}/species/{k}", params={})
    print(f"VERIFY {probe_name} key {k}: name={result(v,'canonicalName')} rank={result(v,'rank')} "
          f"nubKey={result(v,'nubKey')} datasetKey={result(v,'datasetKey')} "
          f"numDescendants={result(v,'numDescendants')}")
    out["verify_first"] = {"name": probe_name, "key": k, "canonicalName": result(v, "canonicalName"),
                           "rank": result(v, "rank"), "nubKey": result(v, "nubKey"),
                           "datasetKey": result(v, "datasetKey"),
                           "numDescendants": result(v, "numDescendants")}

# Step 3: occurrence counts — total vs hasMedia — per order (real filtering test)
rows = []
for nm, info in keys.items():
    tk = str(info["usageKey"])
    tot = get(S, f"tot_{nm}", f"{B}/occurrence/search", params={"taxonKey": tk, "limit": "0"})
    med = get(S, f"med_{nm}", f"{B}/occurrence/search", params={"taxonKey": tk, "limit": "0", "hasMedia": "true"})
    ph = get(S, f"photo_{nm}", f"{B}/occurrence/search",
             params={"taxonKey": tk, "limit": "0", "mediaType": "StillImage"})
    ct, cm, cp = result(tot, "count"), result(med, "count"), result(ph, "count")
    rows.append({"order": nm, "usageKey": tk, "total_occ": ct, "has_media_occ": cm,
                 "stillimage_occ": cp, "statuses": [tot["http_status"], med["http_status"], ph["http_status"]]})
    print(f"OCC {nm:14s} key={tk:>10s} total={ct} hasMedia={cm} StillImage={cp}")
out["order_counts"] = rows

# sanity: distinct totals prove taxonKey is honoured
tots = [r["total_occ"] for r in rows if isinstance(r["total_occ"], int)]
print("distinct totals?", len(set(tots)), "of", len(tots))
out["taxonkey_honoured"] = len(set(tots)) > 1

json.dump(out, open("docs/audit/evidence/gbif-summary2.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE gbif-summary2.json")
