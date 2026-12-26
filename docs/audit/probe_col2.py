import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "col"
out = {}

# Find the backbone dataset id among listed datasets
d = get(S, "datasets_search_backbone", "https://api.catalogueoflife.org/dataset",
        params={"limit": "100"})
rows = result(d, "result") or []
print("listed:", d["http_status"], len(rows), "of total", result(d, "total"))
cands = [r for r in rows if str(r.get("title", "")).lower().find("backbone") >= 0
         or str(r.get("key", "")).upper() in ("COL", "7DDF6D3D-D5B4-44F1-95CA-F7BDFF87D69A")]
for r in cands[:10]:
    print("   CAND key=", r.get("key"), "| title=", r.get("title"), "| type=", r.get("type"),
          "| origin=", r.get("origin"))
out["backbone_candidates"] = [{"key": r.get("key"), "title": r.get("title"),
                               "type": r.get("type")} for r in cands]
out["total_checklists"] = result(d, "total")

# The canonical COL backbone key (also GBIF's COL backbone source)
for k in ["7DDF6D3D-D5B4-44F1-95CA-F7BDFF87D69A", "3"]:
    t = get(S, f"taxon_via_{k[:12]}", f"https://api.catalogueoflife.org/dataset/{k}/taxon/Insecta", params={})
    print(f"dataset {k[:14]} Insecta ->", t["http_status"], "|", json.dumps(t.get("json"), ensure_ascii=False)[:220])
    out[f"insecta_ds_{k[:12]}"] = {"status": t["http_status"], "snippet": t["snippet"][:300]}

# Checklist usage stats endpoint (coverage of orders)
u = get(S, "dataset_metrics", "https://api.catalogueoflife.org/dataset/7DDF6D3D-D5B4-44F1-95CA-F7BDFF87D69A", params={})
print("dataset detail:", u["http_status"], json.dumps(u.get("json"), ensure_ascii=False)[:400])
out["ds_detail"] = {"status": u["http_status"], "keys": sorted((u.get("json") or {}).keys()),
                    "license_field": (u.get("json") or {}).get("license"),
                    "etiquette": (u.get("json") or {}).get("etiquette"),
                    "snippet": u["snippet"][:400]}

json.dump(out, open("docs/audit/evidence/col-summary2.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE col-summary2.json")
