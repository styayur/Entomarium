import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "col"
DS = "3"
B = f"https://api.catalogueoflife.org/dataset/{DS}"
out = {}

# A) dataset metadata: license literal + size + version
a = get(S, "ds3_meta", B, params={})
j = a.get("json") or {}
print("A ds3:", a["http_status"], "| title:", j.get("title"), "| license:", repr(j.get("license")),
      "| size:", j.get("size"), "| version:", j.get("version"), "| issued:", j.get("issued"))
print("   contact:", json.dumps(j.get("contact"))[:160])
print("   etiquette:", json.dumps(j.get("etiquette"))[:200])
out["meta"] = {"status": a["http_status"], "title": j.get("title"), "license": j.get("license"),
               "size": j.get("size"), "version": j.get("version"), "issued": j.get("issued"),
               "keys": sorted(j.keys())}

# B) name usage for Insecta via search endpoint (correct route)
b = get(S, "nameusage_search_insecta", f"{B}/nameusage/search",
        params={"q": "Insecta", "limit": "3"})
res = result(b, "result") or []
print("B nameusage/search Insecta:", b["http_status"], "total=", result(b, "total"), "n=", len(res))
for x in res[:3]:
    print("   ", x.get("scientificName"), "| rank", x.get("rank"), "| key", x.get("key"),
          "| status", x.get("status"), "| children?", x.get("numDescendants") or x.get("ext"))
out["insecta_search"] = {"status": b["http_status"], "total": result(b, "total"),
                         "rows": [{"name": x.get("scientificName"), "rank": x.get("rank"),
                                   "key": x.get("key"), "status": x.get("status")} for x in res]}

# C) media presence anywhere in COL taxon records?
c = get(S, "nameusage_coleoptera", f"{B}/nameusage/search", params={"q": "Coleoptera", "limit": "2"})
cr = result(c, "result") or []
ckey = cr[0].get("key") if cr else None
print("C Coleoptera key:", ckey, "total:", result(c, "total"))
if ckey:
    d = get(S, "nameusage_detail", f"{B}/nameusage/{ckey}", params={})
    dj = d.get("json") or {}
    body = json.dumps(dj, ensure_ascii=False)
    print("   detail keys:", sorted(dj.keys()))
    print("   has 'media':", "media" in dj, "| mentions image:", "image" in body.lower(),
          "| mentions figure:", "figure" in body.lower())
    out["detail"] = {"status": d["http_status"], "keys": sorted(dj.keys()),
                     "has_media_field": "media" in dj,
                     "mentions_image": "image" in body.lower()}
    # children -> ordinal coverage
    e = get(S, "children_insecta_orders", f"{B}/nameusage/", params={}) if False else None

# D) ordinal coverage: children of Insecta class
if out["insecta_search"]["rows"]:
    ikey = next((r["key"] for r in out["insecta_search"]["rows"]
                 if str(r["name"]).lower() == "insecta"), out["insecta_search"]["rows"][0]["key"])
    f = get(S, "children_of_insecta", f"{B}/nameusage/{ikey}/children", params={"limit": "40"})
    ch = result(f, "result") or []
    ranks = collections.Counter(str(x.get("rank")).lower() for x in ch)
    orders = [x.get("scientificName") for x in ch if str(x.get("rank")).upper() == "ORDER"]
    print("D children of Insecta(key %s):" % ikey, f["http_status"], "total=", result(f, "total"),
          "n=", len(ch), "| ranks:", dict(ranks))
    print("   ORDER names:", orders)
    out["children"] = {"status": f["http_status"], "insecta_key": ikey,
                       "total_children": result(f, "total"), "n_returned": len(ch),
                       "rank_counts": dict(ranks), "order_names": orders,
                       "sample_licenses": [x.get("origin") for x in ch][:8]}

json.dump(out, open("docs/audit/evidence/col-summary3.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE col-summary3.json")
