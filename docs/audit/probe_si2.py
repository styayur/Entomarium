import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "smithsonian"
B = "https://api.si.edu/openaccess/api/v1.0"
K = "DEMO_KEY"
out = {}

# A) what does the top-level search actually offer? dump rowCount + facets shape
pa = get(S, "search_meta", f"{B}/search", params={"q": 'Insecta', "api_key": K, "rows": "1"})
resp = (pa.get("json") or {}).get("response") or {}
print("A status", pa["http_status"], "| response keys:", list(resp.keys()),
      "| rowCount:", resp.get("rowCount"), "| message:", str(resp.get("message"))[:200],
      "| facets:", json.dumps(resp.get("facets"))[:300])
out["search_shape"] = {"status": pa["http_status"], "keys": list(resp.keys()),
                       "rowCount": resp.get("rowCount"), "message": str(resp.get("message"))[:300]}

# B) /count endpoint for insect-related terms
for label, q in [("insecta", 'taxon:"Insecta"'), ("insects_free", "Insecta"),
                 ("coleoptera", "Coleoptera"), ("lepidoptera", "Lepidoptera")]:
    pc = get(S, f"count_{label}", f"{B}/count", params={"q": q, "api_key": K})
    body = json.dumps(pc.get("json"), ensure_ascii=False)[:300]
    print("B count", label, pc["http_status"], body)
    out[f"count_{label}"] = {"status": pc["http_status"], "body": body, "q": q}

# C) rows endpoint scoped to a unit known to hold specimens; inspect dso_type presence
pc2 = get(S, "rows_insecta_full", f"{B}/search",
          params={"q": 'taxon:"Insecta"', "api_key": K, "rows": "5"})
rows = result(pc2, "response/rows") or []
print("C rows:", pc2["http_status"], "n=", len(rows))
types = collections.Counter(r.get("type") for r in rows)
units = collections.Counter(r.get("unitCode") for r in rows)
print("   types:", dict(types), "| units:", dict(units))
dso_vals = collections.Counter()
media_urls = 0
for r in rows:
    ds = r.get("descriptiveData")
    if isinstance(ds, list):
        for d in ds:
            if isinstance(d, dict) and "dso" in str(d).lower():
                dso_vals[json.dumps(d, ensure_ascii=False)[:120]] += 1
    c = r.get("content")
    if isinstance(c, dict):
        for grp in c.values():
            if isinstance(grp, dict):
                for items in grp.values():
                    if isinstance(items, list):
                        for it in items:
                            if isinstance(it, dict) and str(it.get("content", "")).startswith("http"):
                                media_urls += 1
print("   dso entries:", dict(list(dso_vals.items())[:5]), "| http content items:", media_urls)
out["rows_sample"] = {"status": pc2["http_status"], "n": len(rows), "types": dict(types),
                      "units": dict(units), "dso_entries": list(dso_vals)[:8],
                      "http_content_items": media_urls,
                      "first_row_keys": list(rows[0].keys()) if rows else []}

# D) The documented facet route uses type-specific endpoints; try /content and type filter
pd = get(S, "search_type_dso", f"{B}/search",
         params={"q": 'Insecta AND type:"dso"', "api_key": K, "rows": "3"})
print("D type:dso query", pd["http_status"], "rows:", len(result(pd, "response/rows") or []),
      "rowCount:", result(pd, "response/rowCount"),
      "| msg:", str(result(pd, "response/message"))[:160])
out["type_dso"] = {"status": pd["http_status"], "rows": len(result(pd, "response/rows") or []),
                   "rowCount": result(pd, "response/rowCount"),
                   "snippet": pd["snippet"][:300]}

# E) Check whether an individual record exposes image media + license terms
pe = get(S, "record_detail", f"{B}/ark/67531/ncah_31880041539573", params={"api_key": K})
print("E single-record fetch:", pe["http_status"], pe["snippet"][:200])
out["record_detail"] = {"status": pe["http_status"], "snippet": pe["snippet"][:300]}

# F) Look for an explicit CC0/license marker in a row that has media
pf = get(S, "search_media_rows", f"{B}/search",
         params={"q": 'Insecta AND (content.freetext.mediaType:"image/jpeg")', "api_key": K, "rows": "2"})
print("F media-scoped:", pf["http_status"], "rows:", len(result(pf, "response/rows") or []),
      "| msg:", str(result(pf, "response/message"))[:150])
if result(pf, "response/rows"):
    r0 = result(pf, "response/rows")[0]
    print("   keys:", list(r0.keys()))
    js = json.dumps(r0, ensure_ascii=False)
    for probe in ["rights", "license", "CC0", "Public Domain", "dam"]:
        i = js.lower().find(probe.lower())
        if i >= 0:
            print(f"   found '{probe}':", js[max(0, i-60):i+120])
out["media_rows"] = {"status": pf["http_status"], "rows": len(result(pf, "response/rows") or []),
                     "snippet": pf["snippet"][:400]}

json.dump(out, open("docs/audit/evidence/smithsonian-summary2.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE smithsonian-summary2.json")
