import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"
out = {}

# 1) Taxon lookup for Insecta (backbone usageKey)
p1 = get(S, "taxon_insecta", f"{B}/taxonomy/classification", params={}) if False else \
     get(S, "taxon_lookup_insecta", f"{B}/species", params={"name": "Insecta", "limit": "3"})
matches = result(p1, "results") or []
print("1 species lookup:", p1["http_status"], [(m.get("key"), m.get("canonicalName"), m.get("rank")) for m in matches])
out["taxon_lookup"] = {"status": p1["http_status"],
                       "results": [{"key": m.get("key"), "canonicalName": m.get("canonicalName"),
                                    "rank": m.get("rank"), "nubKey": m.get("nubKey")} for m in matches]}

INSECTA_KEY = None
for m in matches:
    if str(m.get("canonicalName", "")).lower() == "insecta":
        INSECTA_KEY = m.get("key")
print("   Insecta usageKey =", INSECTA_KEY)

# 2) Occurrence search for Insecta -> total + media field presence
if INSECTA_KEY:
    p2 = get(S, "occ_search_insecta", f"{B}/occurrence/search",
             params={"taxonKey": str(INSECTA_KEY), "limit": "3", "hasMedia": "true"})
    occs = result(p2, "results") or []
    print("2 occurrences hasMedia=true:", p2["http_status"], "endOfRecords count:", result(p2, "count"))
    for o in occs[:3]:
        md = o.get("media") or []
        print("   key", o.get("key"), "| basis", o.get("basisOfRecord"),
              "| n_media", len(md),
              "| licenses", [m.get("license") for m in md][:4])
        print("   gbifMediaTypes", [m.get("type") for m in md][:4],
              "| identifiers", [m.get("identifier") for m in md][:2])
    out["occ_hasmedia"] = {
        "status": p2["http_status"], "count_reported": result(p2, "count"),
        "sample": [{"key": o.get("key"), "basisOfRecord": o.get("basisOfRecord"),
                    "n_media": len(o.get("media") or []),
                    "media_licenses": [m.get("license") for m in (o.get("media") or [])],
                    "media_types": [m.get("type") for m in (o.get("media") or [])],
                    "dataGeneralizations": o.get("dataGeneralizations"),
                    "informationWithheld": o.get("informationWithheld"),
                    "publishingOrgKey": o.get("publishingOrganizationKey"),
                    "datasetKey": o.get("datasetKey")} for o in occs],
    }

    # 3) Overall occurrence count WITHOUT hasMedia (to see media coverage ratio denominator)
    p3 = get(S, "occ_count_insecta_all", f"{B}/occurrence/search",
             params={"taxonKey": str(INSECTA_KEY), "limit": "0"})
    print("3 all Insecta occurrences count:", p3["http_status"], result(p3, "count"))
    out["occ_total"] = {"status": p3["http_status"], "count": result(p3, "count")}

    # 4) License facet over insect occurrences that have media
    p4 = get(S, "occ_facet_license", f"{B}/occurrence/search",
             params={"taxonKey": str(INSECTA_KEY), "hasMedia": "true", "limit": "0",
                     "facet": "license"})
    facs = result(p4, "facets") or []
    print("4 license facet:", p4["http_status"])
    for f in facs:
        print("   facet", f.get("key"), [(d.get("value"), d.get("count")) for d in f.get("values", [])])
    out["license_facet_media"] = {"status": p4["http_status"], "facets": facs}

    # 5) Order-level coverage: counts per insect order via taxonKey of each order
    ORDERS = ["Coleoptera", "Lepidoptera", "Hymenoptera", "Diptera", "Hemiptera",
              "Orthoptera", "Odonata", "Blattodea", "Mantodea", "Thysanoptera",
              "Trichoptera", "Ephemeroptera"]
    ord_rows = []
    for i, nm in enumerate(ORDERS):
        lk = get(S, f"taxon_{nm}", f"{B}/species", params={"name": nm, "limit": "1"})
        rs = result(lk, "results") or []
        hit = next((m for m in rs if str(m.get("canonicalName", "")).lower() == nm.lower()), None)
        if not hit:
            ord_rows.append({"order": nm, "lookup_status": lk["http_status"], "resolved": False})
            continue
        cnt = get(S, f"occ_count_{nm}", f"{B}/occurrence/search",
                  params={"taxonKey": str(hit["key"]), "limit": "0"})
        med = get(S, f"occ_count_media_{nm}", f"{B}/occurrence/search",
                  params={"taxonKey": str(hit["key"]), "limit": "0", "hasMedia": "true"})
        ord_rows.append({"order": nm, "usageKey": hit["key"], "rank": hit.get("rank"),
                         "occ_total": result(cnt, "count"), "occ_total_status": cnt["http_status"],
                         "occ_with_media": result(med, "count"), "occ_with_media_status": med["http_status"]})
        print("5", nm, ord_rows[-1]["occ_total"], "total /", ord_rows[-1]["occ_with_media"], "with media")
    out["order_coverage"] = ord_rows
else:
    print("!! could not resolve Insecta key; skipping occurrence probes")

json.dump(out, open("docs/audit/evidence/gbif-summary.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE gbif-summary.json")
