import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

out = {}

# ================= ITIS (names only) =================
S = "itis"
i1 = get(S, "taxonname_Coleoptera", "https://www.itis.gov/ITISServices/jaxrs/TaxonCatalogue/GetTaxonV2.html",
         params={"q": "Coleoptera"})
print("ITIS GetTaxonV2:", i1["http_status"], i1["snippet"][:250])
out["itis_taxon"] = {"status": i1["http_status"], "snippet": i1["snippet"][:300]}

i2 = get(S, "common_names", "https://www.itis.gov/ITISServices/jaxrs/TaxonCatalogue/GetCommonNames.html",
         params={"tsn": "100433"})
print("ITIS common names:", i2["http_status"], i2["snippet"][:250])
out["itis_common"] = {"status": i2["http_status"], "snippet": i2["snippet"][:300]}

i3 = get(S, "xml_hierarchy", "https://www.itis.gov/ITISServices/jaxrs/TaxonCatalogue/GetHierarchyDownward.html",
         params={"tsn": "100433", "rank": "Order"})
print("ITIS hierarchy:", i3["http_status"], i3["snippet"][:250])
out["itis_hierarchy"] = {"status": i3["http_status"], "snippet": i3["snippet"][:300]}

# ================= BHL retry (curl-friendly + alternate host) =================
S = "bhl"
for host in ["https://api.biodiversitylibrary.org/api2/search",
             "http://api.biodiversitylibrary.org/api2/search"]:
    b = get(S, "search_" + ("https" if host.startswith("https") else "http"), host,
            params={"type": "text", "term": "Coleoptera", "format": "json"})
    print("BHL", host[:12], "->", b["http_status"], str(b.get("error", ""))[:120], b["snippet"][:200])
    out["bhl_" + ("https" if host.startswith("https") else "http")] = {
        "status": b["http_status"], "error": b.get("error"), "snippet": b["snippet"][:300]}
    if b["http_status"] == 200:
        break

# ================= Zenodo =================
S = "zenodo"
z1 = get(S, "search_insecta_cc0", "https://zenodo.org/api/records",
         params={"q": 'insects AND filetype:image', "size": "5",
                 "license": "cc0-1.0", "sort": "mostrecent"})
hits = result(z1, "hits/hits")
print("Z1 zenodo cc0 image:", z1["http_status"], "total:", hits if isinstance(hits, int) else result(z1, "hits/total"))
rows = result(z1, "hits/hits") or []
if isinstance(rows, dict):
    rows = []
zs = []
for h in (rows if isinstance(rows, list) else [])[:5]:
    m = h.get("metadata") or {}
    zs.append({"id": h.get("id"), "title": (m.get("title") or "")[:90],
               "license": (m.get("license") or {}).get("id"),
               "type": m.get("type"), "resource_type": (m.get("resource_type") or {}).get("subtype"),
               "n_files": len(h.get("files") or [])})
    print("   ", zs[-1])
out["zenodo_cc0_image"] = {"status": z1["http_status"], "total": hits, "rows": zs}

z2 = get(S, "search_entomology", "https://zenodo.org/api/records",
         params={"q": 'entomology OR insecta', "size": "5", "sort": "mostcited"})
hits2 = result(z2, "hits/hits")
r2 = []
for h in (result(z2, "hits/hits") or [])[:5]:
    m = h.get("metadata") or {}
    r2.append({"id": h.get("id"), "title": (m.get("title") or "")[:80],
               "license": (m.get("license") or {}).get("id"),
               "rtype": (m.get("resource_type") or {}).get("subtype")})
print("Z2 entomology:", z2["http_status"], "total:", hits2 if isinstance(hits2, int) else result(z2, "hits/total"))
for x in r2:
    print("   ", x)
out["zenodo_entomology"] = {"status": z2["http_status"], "total": result(z2, "hits/total"), "rows": r2}

# file-level check on one record: are images directly downloadable?
if r2:
    rid = r2[0]["id"]
    z3 = get(S, f"record_{rid}", f"https://zenodo.org/api/records/{rid}", params={})
    files = result(z3, "files") or []
    print(f"Z3 record {rid}:", z3["http_status"], "n_files:", len(files))
    for f in files[:4]:
        print("   ", f.get("key"), "|", f.get("type"), "|", f.get("size"), "|", (f.get("links") or {}).get("self", "")[:70])
    out["zenodo_record_files"] = {"status": z3["http_status"], "record": rid,
                                  "n_files": len(files),
                                  "files": [{"key": f.get("key"), "type": f.get("type"),
                                             "size": f.get("size")} for f in files[:6]]}

json.dump(out, open("docs/audit/evidence/itis-bhl-zenodo-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE itis-bhl-zenodo-summary.json")
