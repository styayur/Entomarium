import sys, json, time
sys.path.insert(0, "docs/audit")
from _harness import get

S = "smithsonian"
B = "https://api.si.edu/openaccess/api/v1.0"
K = "DEMO_KEY"
out = {}
print("cooldown 4min before final SI attempt...")
time.sleep(240)

# Two only-most-important measurements: dso_type facet + one media-bearing row
r1 = get(S, "final_facet_dso", f"{B}/search",
         params={"q": 'Insecta', "rows": "0", "facet": "dso_type", "api_key": K})
j1 = r1.get("json") or {}
print("F1 status:", r1["http_status"], "| facets:", json.dumps((j1.get("response") or {}).get("facets"))[:300],
      "| rowCount:", (j1.get("response") or {}).get("rowCount"),
      "| err:", str(j1.get("error"))[:120])
out["final_facet"] = {"status": r1["http_status"],
                     "facets": (j1.get("response") or {}).get("facets"),
                     "rowCount": (j1.get("response") or {}).get("rowCount"),
                     "error": str(j1.get("error"))[:200]}

if r1["http_status"] == 200:
    time.sleep(20)
    r2 = get(S, "final_rows_media", f"{B}/search",
             params={"q": 'taxon:"Insecta"', "rows": "3", "api_key": K})
    j2 = r2.get("json") or {}
    rows = (j2.get("response") or {}).get("rows") or []
    print("F2 status:", r2["http_status"], "n rows:", len(rows))
    info = []
    for rr in rows:
        body = json.dumps(rr, ensure_ascii=False)
        info.append({"id": rr.get("id"), "unitCode": rr.get("unitCode"), "type": rr.get("type"),
                     "keys": sorted(rr.keys()), "has_descriptiveData": "descriptiveData" in rr,
                     "mentions_CC0_or_PD": ("CC0" in body or "publicdomain" in body.lower()
                                             or "no known copyright" in body.lower()),
                     "mentions_image_url": bool([k for k in ("dam", "iiif", "media") if k in body.lower()])})
        print("   ", info[-1])
    out["final_rows"] = {"status": r2["http_status"], "rows": info}
else:
    out["final_rows"] = {"skipped": True, "reason": "still rate limited"}

json.dump(out, open("docs/audit/evidence/smithsonian-final.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE smithsonian-final.json")
