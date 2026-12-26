import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"
out = {}

# A) Dataset-level license distribution for insect occurrence datasets.
a = get(S, "datasets_occ_insecta", f"{B}/dataset/search",
        params={"type": "occurrence", "subtype": "null", "limit": "3"})
print("A generic dataset search:", a["http_status"], "count", result(a, "count"))

# B) Occurrence datasets that publish insect media: use /occurrence/datasets?taxonKey
b = get(S, "occurrence_datasets_coleoptera", f"{B}/occurrence/datasets",
        params={"taxonKey": "1470", "limit": "5"})
rows = b.get("json") if isinstance(b.get("json"), list) else (result(b, "results") or [])
print("B /occurrence/datasets Coleoptera:", b["http_status"], "n=", len(rows))
lic = collections.Counter()
det = []
for x in rows[:5]:
    lic[str(x.get("license"))] += 1
    det.append({"key": x.get("key") or x.get("datasetKey"), "title": str(x.get("title") or x.get("name"))[:60],
                "license": x.get("license"), "numOccurrences": x.get("numOccurrences") or x.get("numberOfRecords"),
                "country": x.get("country"), "publishingOrg": x.get("publishingOrganizationKey")})
    print("   ", det[-1])
out["occurrence_datasets"] = {"status": b["http_status"], "license_counts_sampled": dict(lic),
                              "rows": det}

# C) Confirm the StillImage counts are per-order distinct (already seen) and grab one media record fully
c = get(S, "single_occ_with_media", f"{B}/occurrence/search",
        params={"taxonKey": "789", "mediaType": "StillImage", "limit": "1"})  # Odonata
cr = (result(c, "results") or [])
if cr:
    o = cr[0]
    md = (o.get("media") or [{}])[0]
    print("C Odonata occ:", c["http_status"], "| occ key", o.get("key"), "| dataset", o.get("datasetKey"))
    print("   media object keys:", sorted(md.keys()))
    print("   media:", json.dumps({k: str(v)[:90] for k, v in md.items()}, ensure_ascii=False)[:700])
    out["media_object_shape"] = {"status": c["http_status"], "keys": sorted(md.keys()),
                                 "media": {k: str(v)[:200] for k, v in md.items()},
                                 "occ_license": o.get("license"),
                                 "dataset_key": o.get("datasetKey")}
    # D) what is that dataset's declared license?
    if o.get("datasetKey"):
        d = get(S, "dataset_lic_lookup", f"{B}/dataset/{o['datasetKey']}", params={})
        dj = d.get("json") or {}
        print("   dataset license:", d["http_status"], repr(dj.get("license")), "| title", str(dj.get("title"))[:60])
        out["dataset_license_of_media"] = {"status": d["http_status"], "license": dj.get("license"),
                                           "title": dj.get("title")}

json.dump(out, open("docs/audit/evidence/gbif-summary5.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE gbif-summary5.json")
