import sys, json, collections, time
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "smithsonian"
B = "https://api.si.edu/openaccess/api/v1.0"
K = "DEMO_KEY"
out = {}
time.sleep(45)  # let DEMO_KEY rate window reset

# A) dso_type: is it exposed as a searchable field? Try documented facet syntax variants.
variants = [
    ("facet_dso_type", {"q": 'Insecta', "rows": "0", "facet.field": "dso_type"}),
    ("group_dso_type", {"q": 'Insecta', "rows": "0", "group": "true", "indent": "3"}),
    ("search_dso_field", {"q": 'Insecta AND dso_type:"specimen"', "rows": "2"}),
    ("search_contentmode", {"q": 'Insecta AND contentMode:"media"', "rows": "2"}),
]
for label, prm in variants:
    prm = dict(prm); prm["api_key"] = K
    r = get(S, label, f"{B}/search", params=prm)
    resp = (r.get("json") or {}).get("response") or {}
    err = (r.get("json") or {}).get("error")
    print(f"A {label}: {r['http_status']} rowCount={resp.get('rowCount')} "
          f"facets={json.dumps(resp.get('facets'))[:200]} rows={len(resp.get('rows') or [])} "
          f"err={str(err)[:120]}")
    out[label] = {"status": r["http_status"], "rowCount": resp.get("rowCount"),
                  "facets": resp.get("facets"), "n_rows": len(resp.get("rows") or []),
                  "message": str(resp.get("message"))[:160], "error": str(err)[:200]}
    if r["http_status"] == 429:
        print("   rate limited; sleeping 60s")
        time.sleep(60)

# B) Look at one row that contains media to see image URLs + any rights statement
r = get(S, "row_with_media", f"{B}/search", params={"q": 'NMNHENTO Insecta', "rows": "3", "api_key": K})
rows = ((r.get("json") or {}).get("response") or {}).get("rows") or []
print("B status", r["http_status"], "rowCount", (r.get("json") or {}).get("response", {}).get("rowCount"), "n", len(rows))
found = []
for rr in rows:
    body = json.dumps(rr, ensure_ascii=False)
    has_http = "https://" in body
    imgs = [u for u in __import__("re").findall(r'https?://[^"\\\s]+', body)][:6]
    found.append({"id": rr.get("id"), "unitCode": rr.get("unitCode"), "type": rr.get("type"),
                  "has_links": has_http, "links_sample": imgs[:4],
                  "mentions_rights": ("rights" in body.lower()), "mentions_CC0": ("CC0" in body or "publicdomain" in body.lower())})
    print("   ", found[-1])
out["row_media_check"] = {"status": r["http_status"], "rows": found,
                          "rowCount": (r.get("json") or {}).get("response", {}).get("rowCount")}

json.dump(out, open("docs/audit/evidence/smithsonian-summary3.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE smithsonian-summary3.json")
