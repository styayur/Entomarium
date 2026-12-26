import sys, json, collections
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "wikimedia_commons"
API = "https://commons.wikimedia.org/w/api.php"
summary = {}

# Probe 1: Category-based insect media query (files directly in Category:Coleoptera)
p1 = get(S, "categorymembers_coleoptera", API,
         params={"action": "query", "list": "categorymembers",
                 "cmtitle": "Category:Coleoptera", "cmtype": "file",
                 "cmlimit": "5", "format": "json", "formatversion": "2"})
titles = [m.get("title") for m in (result(p1, "query/categorymembers") or [])]
print("P1", p1["http_status"], "n=", len(titles), titles[:3])
print("P1 cmcontinue present:", bool(result(p1, "continue")))
summary["categorymembers"] = {
    "status": p1["http_status"], "titles": titles,
    "has_continue_token": bool(result(p1, "continue")),
    "continue": result(p1, "continue"),
    "snippet": p1["snippet"][:400],
}

# Probe 2: extmetadata / LicenseShortName per file
if titles:
    p2 = get(S, "extmetadata_batch", API,
             params={"action": "query", "prop": "imageinfo",
                     "iiprop": "extmetadata|url|size|mime",
                     "iiextmetadatafilter":
                     "LicenseShortName|License|UsageTerms|AttributionRequired|Attribution|CCNonCommer"
                     "cial|CCNoDerivs|LicenseURL|Restrictions|FileTimestamp|ObjectType",
                     "titles": "|".join(titles[:5]),
                     "format": "json", "formatversion": "2"})
    pages = result(p2, "query/pages") or []
    rows = []
    lic_counter = collections.Counter()
    for pg in pages:
        ii = (pg.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata") or {}

        def v(k):
            return (em.get(k) or {}).get("value")
        lic = v("LicenseShortName")
        lic_counter[str(lic)] += 1
        rows.append({
            "title": pg.get("title"), "pageid": pg.get("pageid"),
            "LicenseShortName": lic, "License": v("License"),
            "UsageTerms": v("UsageTerms"),
            "AttributionRequired": v("AttributionRequired"),
            "CCNonCommercial": v("CCNonCommercial"),
            "CCNoDerivs": v("CCNoDerivs"),
            "LicenseURL": v("LicenseURL"),
            "thumburl": ii.get("thumburl"), "width": ii.get("width"),
            "height": ii.get("height"), "mime": ii.get("mime"),
        })
    print("P2", p2["http_status"])
    for r_ in rows:
        print("   ", r_["title"], "|", r_["LicenseShortName"], "|", r_["UsageTerms"],
              "| AttrReq:", r_["AttributionRequired"], "| NC:", r_["CCNonCommercial"])
    summary["extmetadata"] = {"status": p2["http_status"], "rows": rows,
                              "license_counts": dict(lic_counter),
                              "snippet": p2["snippet"][:400]}

# Probe 3: searchFileFor "Coleoptera" -> category hit + numeric category info
p3 = get(S, "searchfilefor_coleoptera", API,
         params={"action": "query", "list": "allimages", "aimessage": "y",
                 "aiprefix": "", "ailimit": "1", "format": "json"})
print("P3 sanity allimages", p3["http_status"])

# Probe 4: MediaWiki Search API scoped to File namespace for insects (media discovery route)
p4 = get(S, "search_file_ns_insecta", API,
         params={"action": "query", "list": "search", "srsearch":
                 "filetype:bitmap Insecta", "srnamespace": "6", "srlimit": "5",
                 "format": "json", "formatversion": "2"})
hits = result(p4, "query/search") or []
print("P4", p4["http_status"], "hits", len(hits), "total hits:",
      result(p4, "search-info/totalhits"))
summary["search_file_ns"] = {
    "status": p4["http_status"],
    "totalhits": result(p4, "search-info/totalhits"),
    "titles": [h.get("title") for h in hits],
    "snippet": p4["snippet"][:400],
}

# Probe 5: categoryinfo on a broad insect category (PLATFORM-REPORTED counts only)
p5 = get(S, "categoryinfo_insecta", API,
         params={"action": "query", "prop": "categoryinfo",
                 "titles": "Category:Insecta|Category:Coleoptera|Category:Lepidoptera",
                 "clshow": "!hidden", "format": "json", "formatversion": "2"})
ci_rows = []
for pg in (result(p5, "query/pages") or []):
    ci = pg.get("categoryinfo") or {}
    ci_rows.append({"title": pg.get("title"), "files": ci.get("files"),
                    "subcats": ci.get("pages") and None,
                    "size": ci.get("size"), "members": ci.get("members")})
print("P5", p5["http_status"], ci_rows)
summary["categoryinfo"] = {"status": p5["http_status"], "rows": ci_rows,
                           "snippet": p5["snippet"][:400]}

with open("docs/audit/evidence/wikimedia-summary.json", "w", encoding="utf-8") as fh:
    json.dump(summary, fh, ensure_ascii=False, indent=2)
print("WROTE wikimedia-summary.json")
