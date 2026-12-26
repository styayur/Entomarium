import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

out = {}

# ---- Zenodo: license facet for insect images (the key redistribution question) ----
S = "zenodo"
z = get(S, "facet_license_images", "https://zenodo.org/api/records",
        params={"q": "insects", "size": "1", "facets": "license", "resource_type": "image"})
j = z.get("json") or {}
aggs = (j.get("aggregations") or {}).get("license") or {}
buck = [(b.get("key"), b.get("doc_count")) for b in (aggs.get("buckets") or [])]
print("Z1 insects+image:", z["http_status"], "total:", (j.get("hits") or {}).get("total"))
print("   license buckets:", buck[:12])
out["zenodo_insect_images"] = {"status": z["http_status"], "total": (j.get("hits") or {}).get("total"),
                               "license_buckets": buck[:15], "params": z["params"]}

# CC0 specifically
z2 = get(S, "cc0_insect_images", "https://zenodo.org/api/records",
         params={"q": 'insects AND resource_type:image', "size": "3"})
print("Z2:", z2["http_status"], "total:", (z2.get("json") or {}).get("hits", {}).get("total"))
rows = []
for h in ((z2.get("json") or {}).get("hits", {}).get("hits") or [])[:3]:
    m = h.get("metadata") or {}
    rows.append({"id": h.get("id"), "title": str(m.get("title"))[:80],
                 "license": (m.get("license") or {}).get("id"),
                 "rtype": (m.get("resource_type") or {}).get("subtype")})
    print("   ", rows[-1])
out["zenodo_rtype_query"] = {"status": z2["http_status"],
                             "total": (z2.get("json") or {}).get("hits", {}).get("total"), "rows": rows}

# ---- Plazi via GBIF /dataset with publishingOrganizationKey search ----
S = "plazi"
p = get(S, "dataset_search_plazi_pub", "https://api.gbif.org/v1/dataset/publishingorganization",
        params={"country": "CH", "limit": "1"}) if False else None
p2 = get(S, "grbio_or_org_get", "https://api.gbif.org/v1/organization/3f8e4a9c-1b0d-4c1e-9b3f-7e2a1c5d6f8b", params={})
print("P-guess org:", p2["http_status"])
# Use the dataset endpoint's free-text on contributor/publisher instead
p3 = get(S, "datasets_title_plazi", "https://api.gbif.org/v1/dataset/search",
         params={"q": '"Plazi"', "limit": "3"}) if False else None
p4 = get(S, "occ_network_key", "https://api.gbif.org/v1/occurrence/search",
         params={"publishingOrg": "94d1c768-2672-4b3c-9ac6-12ce52a1e911", "limit": "1"})
print("P4 publishingOrg test:", p4["http_status"], "count:", result(p4, "count"), p4["snippet"][:150])
out["plazi_via_guess"] = {"status": p4["http_status"], "count": result(p4, "count")}

# The reliable route: GBIF occurrences filtered by datasetKey of a known Plazi checklist.
# Instead, verify that datasetKey filtering works at all using a real insect dataset key.
ds = get(S, "find_insect_datasets", "https://api.gbif.org/v1/dataset/search",
         params={"q": "Coleoptera", "limit": "3"})
dd = result(ds, "results") or []
print("DS search Coleoptera:", ds["http_status"], "n=", len(dd))
drow = []
for x in dd[:3]:
    print("   ", x.get("key"), "|", str(x.get("title"))[:45], "| lic", x.get("license"), "| type", x.get("type"))
    drow.append({"key": x.get("key"), "title": x.get("title"), "license": x.get("license")})
out["gbif_dataset_search"] = {"status": ds["http_status"], "rows": drow}
if drow:
    chk = get(S, "datasetkey_filter_retest", "https://api.gbif.org/v1/occurrence/search",
              params={"datasetKey": drow[0]["key"], "limit": "0"})
    print("   retest datasetKey", drow[0]["key"], "-> count", result(chk, "count"))
    out["datasetkey_retest"] = {"key": drow[0]["key"], "count": result(chk, "count"),
                                "unfiltered_total_ref": 3922273859}

# ---- ITIS final reachability statement (retry once more, longer gap) ----
S = "itis"
import time
time.sleep(5)
i = get(S, "final_try_rest", "https://www.itis.gov/ITISServices/rest/services/TaxonCatalogue/GetTaxonomicRankNameList.html", params={})
print("ITIS final:", i["http_status"], str(i.get("error", ""))[:110])
out["itis_final"] = {"status": i["http_status"], "error": str(i.get("error", ""))[:200]}

json.dump(out, open("docs/audit/evidence/round3-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE round3-summary.json")
