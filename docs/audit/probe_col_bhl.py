import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

out = {}

# ============ CATALOGUE OF LIFE ============
S = "col"
c1 = get(S, "checklists_root", "https://api.catalogueoflife.org/dataset", params={})
print("COL /dataset:", c1["http_status"], c1["snippet"][:200])
out["col_dataset"] = {"status": c1["http_status"], "snippet": c1["snippet"][:300]}

c2 = get(S, "backbone_usage_insecta", "https://api.catalogueoflife.org/dataset/COL/taxon/Insecta", params={})
print("COL backbone Insecta:", c2["http_status"], "| key", result(c2, "key"), "| rank", result(c2, "rank"),
      "| name", result(c2, "scientificName"), "| numDescendants?", result(c2, "numDescendants"))
print("   snippet:", c2["snippet"][:350])
out["col_insecta"] = {"status": c2["http_status"], "key": result(c2, "key"),
                      "rank": result(c2, "rank"), "scientificName": result(c2, "scientificName"),
                      "count": result(c2, "count"), "snippet": c2["snippet"][:400]}

c3 = get(S, "backbone_children_orders", "https://api.catalogueoflife.org/dataset/COL/taxon/Insecta/children",
         params={"limit": "5"})
ch = result(c3, "result") or result(c3, "results") or []
print("COL children:", c3["http_status"], "n=", len(ch), "total=", result(c3, "count") or result(c3, "endOfRecords"))
for x in ch[:5]:
    print("   ", x.get("name"), "|", x.get("rank"))
out["col_children"] = {"status": c3["http_status"], "names": [x.get("name") for x in ch],
                       "ranks": [x.get("rank") for x in ch],
                       "total": result(c3, "count"), "snippet": c3["snippet"][:400]}

# any media/images in COL? check a taxon's media field
c4 = get(S, "backbone_coleoptera_media", "https://api.catalogueoflife.org/dataset/COL/taxon/Coleoptera", params={})
body = json.dumps(c4.get("json"), ensure_ascii=False) if c4.get("json") else ""
print("COL Coleoptera:", c4["http_status"], "| has 'media' key:", '"media"' in body,
      "| has 'figures':", '"figures"' in body, "| size", len(body))
out["col_coleoptera"] = {"status": c4["http_status"], "has_media_field": '"media"' in body,
                         "keys": sorted((c4.get("json") or {}).keys()),
                         "snippet": c4["snippet"][:300]}

# ============ BHL ============
S = "bhl"
b1 = get(S, "search_insecta", "https://api.biodiversitylibrary.org/api2/search",
         params={"type": "text", "term": "Coleoptera", "format": "json", "pages": "1"})
print("BHL search:", b1["http_status"], b1["snippet"][:280])
results = result(b1, "result") or result(b1, "results") or []
out["bhl_search"] = {"status": b1["http_status"], "n_results_top": len(results),
                     "top_keys": sorted((b1.get("json") or {}).keys()),
                     "requestid": result(b1, "requestId"), "snippet": b1["snippet"][:400]}

b2 = get(S, "browse_titles", "https://api.biodiversitylibrary.org/api2/browse/titles",
         params={"searchText": "insects", "format": "json", "pageSize": "3"})
print("BHL browse titles:", b2["http_status"], b2["snippet"][:280])
out["bhl_browse"] = {"status": b2["http_status"], "snippet": b2["snippet"][:400],
                     "top_keys": sorted((b2.get("json") or {}).keys())}

# does BHL expose usage rights / license in metadata?
b3 = get(S, "try_part_metadata", "https://api.biodiversitylibrary.org/api2/bibliographic/22597",
         params={"format": "json"})
bb = json.dumps(b3.get("json"), ensure_ascii=False) if b3.get("json") else ""
print("BHL bibliographic:", b3["http_status"], "| mentions License:", "icense" in bb,
      "| mentions UsageRights:", "sageRights" in bb, "| mentions PublicDomain:", "ublicDomain" in bb)
if "icense" in bb:
    i = bb.find("icense"); print("   ...", bb[max(0,i-60):i+140])
out["bhl_biblio"] = {"status": b3["http_status"], "mentions_license": "icense" in bb,
                     "mentions_usage_rights": "sageRights" in bb,
                     "snippet": b3["snippet"][:400]}

json.dump(out, open("docs/audit/evidence/col-bhl-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE col-bhl-summary.json")
