import sys, json, collections, time
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"
out = {}

# A) Correct facet syntax (top-level "facet" param, not nested in response key we read before)
a = get(S, "facet_mediaType", f"{B}/occurrence/search",
        params={"taxonKey": "216", "limit": "0", "facet": "mediaType,license,basisOfRecord"})
facs = a.get("json", {}).get("facets") or []
print("A facet status", a["http_status"], "count", a.get("json", {}).get("count"))
for f in facs:
    vals = [(v.get("value"), v.get("count"), v.get("title")) for v in f.get("values", [])]
    print("   facet:", f.get("key"), "->", vals[:12])
out["facets"] = {"status": a["http_status"], "insecta_count": a.get("json", {}).get("count"),
                 "facets": facs}

# B) Download (bulk) feasibility: does the download API accept an insect query?
b = get(S, "download_preview", f"{B}/occurrence/download/request", params={}) if False else None
prev = get(S, "download_predicate_preview", f"{B}/occurrence/download/preview",
           params={"taxonKey": "216", "limit": "5"})
print("B download/preview:", prev["http_status"], prev["snippet"][:300])
out["download_preview"] = {"status": prev["http_status"], "snippet": prev["snippet"][:400],
                          "total_records": result(prev, "totalRecords"),
                          "downloaders": len(result(prev, "downloaders") or [])}

# C) DOI / citation for attribution obligations
c = get(S, "dataset_insecta_owner", f"{B}/network/organization", params={"limit": "1"})
print("C network org list:", c["http_status"], "count", result(c, "count"))

# D) Verify a PRESERVED_SPECIMEN insect record WITH media to see specimen-image licensing
d = get(S, "occ_specimen_media", f"{B}/occurrence/search",
        params={"taxonKey": "216", "basisOfRecord": "PRESERVED_SPECIMEN",
                "mediaType": "StillImage", "limit": "4"})
dr = result(d, "results") or []
print("D PRESERVED_SPECIMEN + StillImage count:", d["http_status"], result(d, "count"), "n=", len(dr))
sp = []
for o in dr:
    md = o.get("media") or []
    sp.append({"key": o.get("key"), "n_media": len(md),
               "media_licenses": [str(m.get("license"))[:80] for m in md],
               "occ_license": o.get("license"),
               "identifiers": [str(m.get("identifier"))[:70] for m in md][:2],
               "formats": [m.get("format") for m in md][:3],
               "publishingOrg": str(o.get("publishingOrganizationKey"))[:36],
               "datasetName": o.get("datasetName"),
               "institutionCode": o.get("institutionCode")})
    print(f"   {o.get('key')} inst={o.get('institutionCode')} n_media={len(md)} "
          f"occ_lic={o.get('license')} media_lic={[str(m.get('license'))[:40] for m in md]}")
out["specimen_media"] = {"status": d["http_status"], "count": result(d, "count"), "sample": sp}

json.dump(out, open("docs/audit/evidence/gbif-summary4.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE gbif-summary4.json")
