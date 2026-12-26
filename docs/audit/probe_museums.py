import sys, json, collections, time
sys.path.insert(0, "docs/audit")
from _harness import get, result

out = {}

# ---------- ITIS: try documented REST base with retries ----------
S = "itis"
cands = [
    ("GetTaxonV2", "https://www.itis.gov/ITISServices/rest/services/TaxonCatalogue/GetTaxonV2.html", {"q": "Coleoptera"}),
    ("hierarchydown", "https://www.itis.gov/ITISServices/rest/services/TaxonCatalogue/GetHierarchyDownward.html", {"tsn": "100433"}),
    ("commonnames", "https://www.itis.gov/ITISServices/rest/services/TaxonCatalogue/GetCommonNames.html", {"tsn": "100433"}),
]
for label, url, prm in cands:
    got = None
    for attempt in range(3):
        r = get(S, f"{label}_try{attempt}", url, params=prm)
        if r["http_status"] != "ERROR":
            got = r
            break
        time.sleep(2)
    st = got["http_status"] if got else "ERROR"
    ct = (got or {}).get("resp_headers", {}).get("Content-Type", "")
    print(f"ITIS {label}: {st} | ctype={ct[:40]} | {str((got or {}).get('snippet',''))[:180]}")
    out[f"itis_{label}"] = {"status": st, "content_type": ct,
                            "snippet": str((got or {}).get("snippet", ""))[:300],
                            "error": (got or {}).get("error")}

# ---------- NHM London data portal ----------
S = "nhm"
n1 = get(S, "collections_query_specimens", "https://data.nhm.ac.uk/collections/object/search",
         params={"q_json": json.dumps({"where": [{"type": "term", "field": "classification.ephemeralorder",
                                                  "value": "Coleoptera"}]}), "rows": "2"})
print("NHM collections object search:", n1["http_status"], str(n1.get("error", ""))[:90], n1["snippet"][:250])
out["nhm_object_search"] = {"status": n1["http_status"], "error": n1.get("error"),
                            "ctype": n1.get("resp_headers", {}).get("Content-Type", ""),
                            "snippet": n1["snippet"][:350]}

n2 = get(S, "json_api_root", "https://data.nhm.ac.uk/json/definition", params={})
print("NHM json/definition:", n2["http_status"], n2["snippet"][:250])
out["nhm_definition"] = {"status": n2["http_status"], "snippet": n2["snippet"][:350]}

# ---------- Naturalis biodiversity API ----------
S = "naturalis"
t1 = get(S, "taxonomic_xls", "https://data.naturalis.nl/api/v1/taxonomic-record/search",
         params={"q": "Insecta", "size": "3", "format": "json"})
print("Naturalis taxonomic-record:", t1["http_status"], t1["snippet"][:260])
out["nat_taxonomic"] = {"status": t1["http_status"], "total_hits": result(t1, "hits/totalHits"),
                        "snippet": t1["snippet"][:350]}

t2 = get(S, "material_entity_media", "https://data.naturalis.nl/api/v1/material-entity/search",
         params={"q": "Coleoptera AND media.guid:*", "size": "3", "fl": "id,media,scientificName,taxon",
                 "format": "json"})
print("Naturalis material-entity+media:", t2["http_status"], "total:", result(t2, "hits/totalHits"))
print("   snippet:", t2["snippet"][:280])
docs = result(t2, "docs") or []
mt = []
for d in docs[:3]:
    md = d.get("media") or []
    mt.append({"id": d.get("id"), "n_media": len(md),
               "media_licenses": [str(m.get("license"))[:60] for m in md][:4],
               "media_types": [m.get("mimetype") or m.get("type") for m in md][:4],
               "media_urls": [str(m.get("renderedInURI") or m.get("URL") or m.get("identifier"))[:70] for m in md][:2]})
    print("   ", mt[-1])
out["nat_material_media"] = {"status": t2["http_status"], "total_hits": result(t2, "hits/totalHits"),
                             "sample": mt}

# ---------- Plazi / TreatmentBank via GBIF-backed keys ----------
S = "plazi"
p1 = get(S, "gbif_dataset_plazi", "https://api.gbif.org/v1/dataset/search",
         params={"q": "Plazi", "limit": "3"})
pr = result(p1, "results") or []
print("Plazi dataset search:", p1["http_status"], "n=", len(pr))
plazi_ds = []
for x in pr[:3]:
    print("   ", x.get("key"), "|", str(x.get("title"))[:60], "| license:", x.get("license"))
    plazi_ds.append({"key": x.get("key"), "title": x.get("title"), "license": x.get("license"),
                     "type": x.get("type"), "pubKey": x.get("publishingOrganizationKey")})
out["plazi_datasets"] = {"status": p1["http_status"], "rows": plazi_ds}

p2 = get(S, "plazi_occurrences", "https://api.gbif.org/v1/occurrence/search",
         params={"datasetKey": "8b2f436b-944d-4e9b-a464-460e327beb3b", "limit": "2"})
print("Plazi occurrences:", p2["http_status"], "count:", result(p2, "count"), p2["snippet"][:200])
out["plazi_occ"] = {"status": p2["http_status"], "count": result(p2, "count"),
                    "snippet": p2["snippet"][:300]}

# ---------- AntWeb ----------
S = "antweb"
aw = get(S, "antweb_home_api", "https://www.antweb.org/api.do", params={})
print("AntWeb api.do:", aw["http_status"], str(aw.get("error", ""))[:90], aw["snippet"][:250])
out["antweb_api"] = {"status": aw["http_status"], "error": aw.get("error"),
                     "ctype": aw.get("resp_headers", {}).get("Content-Type", ""),
                     "snippet": aw["snippet"][:350]}

aw2 = get(S, "antweb_specimen_query", "https://www.antweb.org/api.do",
          params={"query_name": "Formica", "rank": "genus", "include_images": "1"})
print("AntWeb query:", aw2["http_status"], str(aw2.get("error", ""))[:90], aw2["snippet"][:250])
out["antweb_query"] = {"status": aw2["http_status"], "error": aw2.get("error"),
                       "snippet": aw2["snippet"][:350]}

# ---------- Orthoptera Species File ----------
S = "osf"
o1 = get(S, "osf_pages", "https://orthoptera.speciesfile.org/HomePage/Orthoptera/SpeciesIndex.aspx", params={})
print("OSF index page:", o1["http_status"], "bytes:", o1.get("body_bytes"), o1["snippet"][:200])
out["osf_page"] = {"status": o1["http_status"], "bytes": o1.get("body_bytes"),
                   "ctype": o1.get("resp_headers", {}).get("Content-Type", ""),
                   "snippet": o1["snippet"][:300]}

o2 = get(S, "osf_api_probe", "https://orthoptera.speciesfile.org/api/species", params={})
print("OSF /api/species:", o2["http_status"], str(o2.get("error", ""))[:90], o2["snippet"][:200])
out["osf_api"] = {"status": o2["http_status"], "error": o2.get("error"),
                  "ctype": o2.get("resp_headers", {}).get("Content-Type", ""),
                  "snippet": o2["snippet"][:300]}

json.dump(out, open("docs/audit/evidence/museum-sources-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE museum-sources-summary.json")
