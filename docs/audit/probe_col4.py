import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "col"
B = "https://api.catalogueoflife.org/dataset/3"
out = {}

# A) Insecta class id from classification (seen in search hit)
INSECTA_ID = "06ec82f1-dd3d-43e1-a75f-b5cd4198e804"
a = get(S, "insecta_children", f"{B}/nameusage/{INSECTA_ID}/children", params={"limit": "60"})
ch = result(a, "result") or []
ranks = collections.Counter(str(x.get("rank")).lower() for x in ch)
orders = [x.get("name") for x in ch if str(x.get("rank")).lower() == "order"]
print("A children of Insecta:", a["http_status"], "total=", result(a, "total"), "n=", len(ch))
print("   ranks:", dict(ranks))
print("   ORDER names:", orders)
out["insecta_children"] = {"status": a["http_status"], "total": result(a, "total"),
                           "n_returned": len(ch), "rank_counts": dict(ranks),
                           "order_names": orders,
                           "sample_keys_present": sorted(ch[0].keys()) if ch else []}

# B) does any taxon record carry media/images?
b = get(S, "coleoptera_search", f"{B}/nameusage/search", params={"q": "Coleoptera", "limit": "1"})
cr = (result(b, "result") or [])
cid = cr[0].get("id") if cr else None
print("B Coleoptera id:", b["http_status"], cid, "| total", result(b, "total"))
if cid:
    c = get(S, "coleoptera_detail", f"{B}/nameusage/{cid}", params={})
    cj = c.get("json") or {}
    body = json.dumps(cj, ensure_ascii=False)
    print("   detail keys:", sorted(cj.keys()))
    print("   has 'media':", "media" in cj, "| mentions 'image':", "image" in body.lower(),
          "| mentions 'reference':", "reference" in body.lower(), "| mentions distribution:", "distribution" in body.lower())
    out["coleoptera_detail"] = {"status": c["http_status"], "keys": sorted(cj.keys()),
                                 "has_media_field": "media" in cj,
                                 "mentions_image": "image" in body.lower(),
                                 "mentions_distribution": "distribution" in body.lower()}
    # ordinal coverage under Coleoptera -> families
    d = get(S, "coleoptera_children", f"{B}/nameusage/{cid}/children", params={"limit": "5"})
    dc = result(d, "result") or []
    print("   Coleoptera children:", d["http_status"], "total=", result(d, "total"),
          "ranks:", dict(collections.Counter(str(x.get('rank')).lower() for x in dc)))
    out["coleoptera_children"] = {"status": d["http_status"], "total": result(d, "total"),
                                   "rank_counts": dict(collections.Counter(str(x.get('rank')).lower() for x in dc))}

# C) target-order presence check across COL (names only, no media expected)
TARGET = ["Coleoptera","Lepidoptera","Hymenoptera","Diptera","Hemiptera","Orthoptera",
          "Odonata","Blattodea","Mantodea","Thysanoptera","Trichoptera","Ephemeroptera"]
pres = {}
for nm in TARGET:
    p = get(S, f"presence_{nm}", f"{B}/nameusage/search", params={"q": nm, "rank": "order", "limit": "1"})
    rs = result(p, "result") or []
    hit = next((x for x in rs if str(x.get("name", "")).lower() == nm.lower()), rs[0] if rs else None)
    pres[nm] = {"status": p["http_status"], "found": bool(hit),
                "name": hit.get("name") if hit else None,
                "rank": hit.get("rank") if hit else None,
                "total_hits": result(p, "total")}
    print(f"C {nm:14s} found={pres[nm]['found']} rank={pres[nm]['rank']} hits={pres[nm]['total_hits']}")
out["target_order_presence"] = pres
out["orders_resolved"] = sum(1 for v in pres.values() if v["found"])

json.dump(out, open("docs/audit/evidence/col-summary4.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE col-summary4.json  resolved", out["orders_resolved"], "/12")
