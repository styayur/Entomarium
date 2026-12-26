import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

out = {}

# ---- Plazi: find the real publisher/dataset by searching datasets with publishingOrg ----
S = "plazi"
p0 = get(S, "publisher_search", "https://api.gbif.org/v1/organization/search", params={"q": "Plazi"})
rows = result(p0, "results") or []
print("P0 org search:", p0["http_status"], "count", result(p0, "count"))
org_key = None
for o in rows[:3]:
    print("   org", o.get("key"), "|", str(o.get("title"))[:50])
    org_key = org_key or o.get("key")
out["plazi_org"] = {"status": p0["http_status"], "count": result(p0, "count"),
                    "keys": [o.get("key") for o in rows]}

if org_key:
    p1 = get(S, "datasets_of_plazi", f"https://api.gbif.org/v1/organization/{org_key}/dataset",
             params={"limit": "3"})
    ds = result(p1, "results") or []
    print("P1 plazi datasets:", p1["http_status"], "total", result(p1, "count"))
    drow = []
    for x in ds[:3]:
        print("   ds", x.get("key"), "|", str(x.get("title"))[:45], "| license", x.get("license"),
              "| subtype", x.get("subtype"))
        drow.append({"key": x.get("key"), "title": x.get("title"), "license": x.get("license"),
                     "subtype": x.get("subtype")})
    out["plazi_datasets"] = {"status": p1["http_status"], "total": result(p1, "count"), "rows": drow}
    if drow:
        p2 = get(S, "occ_from_plazi_ds", "https://api.gbif.org/v1/occurrence/search",
                 params={"datasetKey": drow[0]["key"], "limit": "2"})
        rr = result(p2, "results") or []
        print("P2 occurrences:", p2["http_status"], "count", result(p2, "count"), "n", len(rr))
        samp = []
        for o in rr:
            samp.append({"key": o.get("key"), "basis": o.get("basisOfRecord"),
                         "taxon": o.get("scientificName"), "occ_lic": o.get("license"),
                         "n_media": len(o.get("media") or []),
                         "subphylum": o.get("phylum"), "class": o.get("class")})
            print("   ", samp[-1])
        out["plazi_occ"] = {"status": p2["http_status"], "count": result(p2, "count"), "sample": samp}

# dataset-key filter test on GBIF (validates my earlier count semantics)
pk = get(S, "datasetkey_filter_test", "https://api.gbif.org/v1/occurrence/search",
         params={"datasetKey": "8b2f436b-944d-4e9b-a464-460e327beb3b", "limit": "0"})
pt = get(S, "no_filter_test", "https://api.gbif.org/v1/occurrence/search", params={"limit": "0"})
print("PK datasetKey-filtered:", result(pk, "count"), "| unfiltered total:", result(pt, "count"))
out["gbif_datasetkey_semantics"] = {"filtered": result(pk, "count"), "unfiltered_total": result(pt, "count")}

# ---- Zenodo: correct query syntax + insect image datasets ----
S = "zenodo"
z = get(S, "records_simple", "https://zenodo.org/api/records", params={"q": "insecta", "size": "5"})
print("Z simple:", z["http_status"], "total:", result(z, "hits/total"))
lics = collections.Counter()
zrows = []
for h in (result(z, "hits/hits") or [])[:5]:
    m = h.get("metadata") or {}
    lid = (m.get("license") or {}).get("id")
    lics[str(lid)] += 1
    zrows.append({"id": h.get("id"), "title": str(m.get("title"))[:70], "license": lid,
                  "rtype": (m.get("resource_type") or {}).get("subtype"),
                  "n_files": len(h.get("files") if isinstance(h.get("files"), list) else [])})
    print("   ", zrows[-1])
out["zenodo_insecta"] = {"status": z["http_status"], "total": result(z, "hits/total"),
                         "license_counts": dict(lics), "rows": zrows}

zc = get(S, "records_cc0_images", "https://zenodo.org/api/records",
         params={"q": 'category:"image"', "size": "5", "accept": "json"})
print("ZC:", zc["http_status"], "total:", result(zc, "hits/total"))
out["zenodo_category_image"] = {"status": zc["http_status"], "total": result(zc, "hits/total"),
                                "snippet": zc["snippet"][:250]}

# facets to learn valid values
zf = get(S, "records_facets", "https://zenodo.org/api/records",
         params={"q": "insects images", "size": "1", "facets": "license,rtype_resource_type"})
j = zf.get("json") or {}
print("ZF status:", zf["http_status"], "total:", (j.get("hits") or {}).get("total"))
aggs = j.get("aggregations") or {}
for k, v in list(aggs.items())[:4]:
    buckets = v.get("buckets") or v.get("buckets_order") or []
    print("   agg", k, [(bb.get("key"), bb.get("doc_count")) for bb in buckets][:8])
out["zenodo_facets"] = {"status": zf["http_status"], "total": (j.get("hits") or {}).get("total"),
                        "aggregations": {k: [(b.get("key"), b.get("doc_count")) for b in (v.get("buckets") or [])][:10]
                                          for k, v in aggs.items()}}

# ---- OSF via curl-friendly path (requests had TLS EOF; retry a few times) ----
S = "osf"
import requests
tries = []
for url in ["https://orthoptera.speciesfile.org/Common/QuerySpecies.aspx",
            "https://orthoptera.speciesfile.org/"]:
    ok = None
    for attempt in range(3):
        r = get(S, f"page_{url.split('/')[-1] or 'root'}_{attempt}", url,
                headers={"Accept": "text/html"}, save_body=True)
        tries.append({"url": url, "status": r["http_status"], "bytes": r.get("body_bytes"),
                      "error": r.get("error")})
        if r["http_status"] not in ("ERROR",):
            ok = r
            break
    print("OSF", url[:55], "->", [t["status"] for t in tries if t["url"] == url])
out["osf_tries"] = tries

json.dump(out, open("docs/audit/evidence/plazi-zenodo-osf-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE plazi-zenodo-osf-summary.json")
