import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"
out = {}

# A) Control test: is hasMedia honoured at all? Compare 3 states for one order.
tk = "1470"  # Coleoptera backbone
a1 = get(S, "ctl_total", f"{B}/occurrence/search", params={"taxonKey": tk, "limit": "0"})
a2 = get(S, "ctl_hasmedia_true", f"{B}/occurrence/search", params={"taxonKey": tk, "limit": "0", "hasMedia": "true"})
a3 = get(S, "ctl_hasmedia_false", f"{B}/occurrence/search", params={"taxonKey": tk, "limit": "0", "hasMedia": "false"})
c1, c2, c3 = result(a1, "count"), result(a2, "count"), result(a3, "count")
print(f"A Coleoptera total={c1} hasMedia=true -> {c2} hasMedia=false -> {c3}")
print("  hasMedia honoured?", not (c2 == c1 == c3))
out["hasmedia_control"] = {"total": c1, "has_media_true": c2, "has_media_false": c3,
                          "honoured": not (c2 == c1 == c3),
                          "statuses": [a1["http_status"], a2["http_status"], a3["http_status"]]}

# B) Fetch REAL occurrences that request media, and count how many carry a media array.
b = get(S, "occ_rows_stillimage", f"{B}/occurrence/search",
        params={"taxonKey": tk, "mediaType": "StillImage", "limit": "5"})
res = result(b, "rows") or result(b, "results") or []
print("B StillImage rows:", b["http_status"], "n=", len(res), "count=", result(b, "count"))
lic_counter = collections.Counter()
type_counter = collections.Counter()
sample = []
for o in res:
    md = o.get("media") or []
    n_with = 1 if md else 0
    for m in md:
        lic_counter[str(m.get("license"))] += 1
        type_counter[str(m.get("type"))] += 1
    sample.append({"key": o.get("key"), "basisOfRecord": o.get("basisOfRecord"),
                   "n_media": len(md),
                   "licenses": [m.get("license") for m in md],
                   "types": [m.get("type") for m in md],
                   "identifiers": [str(m.get("identifier"))[:70] for m in md][:2],
                   "publishingOrg": o.get("publishingOrganizationKey"),
                   "datasetKey": o.get("datasetKey"),
                   "dataGeneralizations": o.get("dataGeneralizations"),
                   "informationWithheld": o.get("informationWithheld"),
                   "occLicenses_field": o.get("license")})
    print(f"   occ {o.get('key')} basis={o.get('basisOfRecord')} n_media={len(md)} "
          f"lic={[m.get('license') for m in md]} occLicense={o.get('license')}")
print("   media license counts:", dict(lic_counter))
print("   media type counts:", dict(type_counter))
out["stillimage_rows"] = {"status": b["http_status"], "count_reported": result(b, "count"),
                         "n_rows": len(res), "rows_with_media_array": sum(1 for s in sample if s["n_media"]),
                         "media_license_counts": dict(lic_counter),
                         "media_type_counts": dict(type_counter), "sample": sample}

# C) Unfiltered insect occurrences: what fraction actually have media, and what licenses?
c = get(S, "occ_rows_plain", f"{B}/occurrence/search", params={"taxonKey": "216", "limit": "5"})
cr = result(c, "results") or []
print("C Insecta(216) plain:", c["http_status"], "count=", result(c, "count"), "n=", len(cr))
plain = []
for o in cr:
    md = o.get("media") or []
    plain.append({"key": o.get("key"), "basis": o.get("basisOfRecord"), "n_media": len(md),
                  "licenses": [m.get("license") for m in md], "occ_license": o.get("license"),
                  "mediaType": [m.get("type") for m in md]})
    print(f"   occ {o.get('key')} basis={o.get('basisOfRecord')} n_media={len(md)} occ_lic={o.get('license')}")
out["plain_insecta"] = {"status": c["http_status"], "count": result(c, "count"),
                       "n_rows": len(cr), "rows_with_media": sum(1 for p in plain if p["n_media"]),
                       "sample": plain}

json.dump(out, open("docs/audit/evidence/gbif-summary3.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE gbif-summary3.json")
