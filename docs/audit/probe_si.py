import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "smithsonian"
BASE = "https://api.si.edu/openaccess/api/v1.0"
DEMO = "DEMO_KEY"
out = {}

# 1) Does the public DEMO_KEY work at all?
p1 = get(S, "search_insecta_demokey", f"{BASE}/search",
         params={"q": 'taxon:"Insecta"', "api_key": DEMO, "rows": "3"})
print("1 DEMO_KEY status:", p1["http_status"], "snippet:", p1["snippet"][:260])
total = result(p1, "response/count") or result(p1, "response/facets")
groups = result(p1, "response/groups") or []
rowcount = len(result(p1, "response/rows") or [])
print("   rows returned:", rowcount, "| top-level keys:", list((p1.get("json") or {}).keys()))
out["demo_key_search"] = {
    "status": p1["http_status"], "rows_returned": rowcount,
    "count_field": result(p1, "response/count"),
    "error": (p1.get("json") or {}).get("error"),
    "snippet": p1["snippet"][:400],
}

# 2) No key at all -> is api_key mandatory?
p2 = get(S, "search_no_key", f"{BASE}/search", params={"q": 'taxon:"Insecta"', "rows": "1"})
print("2 NO-KEY status:", p2["http_status"], "body:", p2["snippet"][:220])
out["no_key"] = {"status": p2["http_status"], "snippet": p2["snippet"][:300]}

# 3) dso_type facet for insects (specimen vs observation etc.)
p3 = get(S, "facet_dso_type", f"{BASE}/search",
         params={"q": 'taxon:"Insecta"', "api_key": DEMO, "rows": "0",
                 "facet": "dso_type"})
fac = result(p3, "response/facets")
print("3 facets status:", p3["http_status"])
print("   raw facets:", json.dumps(fac, ensure_ascii=False)[:900])
out["dso_facet"] = {"status": p3["http_status"],
                    "facets": fac, "count": result(p3, "response/count"),
                    "snippet": p3["snippet"][:500]}

# 4) contentMode / unit_type facets, plus a broad record count sanity check
p4 = get(S, "facet_contentmode", f"{BASE}/search",
         params={"q": "Insecta", "api_key": DEMO, "rows": "0", "facet": "contentMode"})
print("4 contentMode facets:", json.dumps(result(p4, "response/facets"), ensure_ascii=False)[:700])
out["contentmode_facet"] = {"status": p4["http_status"],
                            "facets": result(p4, "response/facets"),
                            "count": result(p4, "response/count")}

# 5) Inspect one full row to see what fields exist (media? license?)
if groups or rowcount:
    src = result(p1, "response/rows") or []
    if src:
        r0 = src[0]
        print("5 sample row keys:", list(r0.keys()))
        cs = r0.get("content") or []
        print("   content parts:", [(c.get("part"), c.get("type")) for c in cs][:6])
        out["sample_row"] = {"keys": list(r0.keys()),
                             "descriptiveData_present": bool(r0.get("descriptiveData")),
                             "guid": r0.get("guid"),
                             "dso_type": [d.get("term") for d in (r0.get("descriptiveData") or [])
                                          if "dso" in str(d).lower()][:4],
                             "content_types": sorted({c.get("type") for c in cs})}
else:
    print("5 no rows to inspect")

# 6) A known-image query: are there media URLs in rows?
p6 = get(S, "search_insect_images", f"{BASE}/search",
         params={"q": 'taxon:"Insecta" AND dso_type:"specimen"', "api_key": DEMO, "rows": "2"})
print("6 specimen-dso query:", p6["http_status"], "count:", result(p6, "response/count"),
      "rows:", len(result(p6, "response/rows") or []))
print("   snippet:", p6["snippet"][:300])
out["specimen_query"] = {"status": p6["http_status"], "count": result(p6, "response/count"),
                         "rows": len(result(p6, "response/rows") or []),
                         "snippet": p6["snippet"][:400]}

json.dump(out, open("docs/audit/evidence/smithsonian-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE smithsonian-summary.json")
