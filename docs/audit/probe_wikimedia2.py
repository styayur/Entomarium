import sys, json, collections, time
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "wikimedia_commons"
API = "https://commons.wikimedia.org/w/api.php"
out = {}

# A) Why were 2 files missing extmetadata? Re-query WITHOUT the filter.
names = ["File:Coleoptera - Magny-les-Hameaux - 2022-03-27 - INPN obs 455338 - 20220327 194944.jpg",
         "File:Coleoptera icon.svg"]
pa = get(S, "extmetadata_nofilter", API,
         params={"action": "query", "prop": "imageinfo",
                 "iiprop": "extmetadata|url|mime|size",
                 "titles": "|".join(names), "format": "json", "formatversion": "2"})
rows = []
for pg in (result(pa, "query/pages") or []):
    ii = (pg.get("imageinfo") or [{}])[0]
    em = ii.get("extmetadata") or {}
    rows.append({"title": pg.get("title"),
                 "em_keys": sorted(em.keys()),
                 "LicenseShortName": (em.get("LicenseShortName") or {}).get("value"),
                 "UsageTerms": (em.get("UsageTerms") or {}).get("value"),
                 "mime": ii.get("mime")})
print("A nofilter:")
for r_ in rows:
    print("  ", r_)
out["nofilter_check"] = {"status": pa["http_status"], "rows": rows}

# B) Larger bounded sample of JPG-only insect media -> license distribution (SAMPLED tier)
pb = get(S, "categorymembers_jpg_coleoptera", API,
         params={"action": "query", "list": "categorymembers",
                 "cmtitle": "Category:Coleoptera", "cmtype": "file",
                 "cmlimit": "20", "format": "json", "formatversion": "2"})
allm = [m.get("title") for m in (result(pb, "query/categorymembers") or [])]
jpgs = [t for t in allm if t.lower().endswith((".jpg", ".jpeg", ".png"))][:10]
print("B category members:", len(allm), "extensions:",
      collections.Counter(t.rsplit('.', 1)[-1].lower() for t in allm))
print("   jpg/png subset:", len(jpgs))
out["category_sample"] = {
    "status": pb["http_status"], "n_returned": len(allm),
    "extensions": dict(collections.Counter(t.rsplit('.', 1)[-1].lower() for t in allm)),
    "jpg_subset": jpgs,
}

lic = collections.Counter()
detail = []
if jpgs:
    pc = get(S, "extmetadata_jpg_batch", API,
             params={"action": "query", "prop": "imageinfo",
                     "iiprop": "extmetadata|url|mime",
                     "iiextmetadatafilter": "LicenseShortName|UsageTerms|AttributionRequired|CCNonCommercial|CCNoDerivs",
                     "titles": "|".join(jpgs), "format": "json", "formatversion": "2"})
    for pg in (result(pc, "query/pages") or []):
        ii = (pg.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata") or {}
        lsn = (em.get("LicenseShortName") or {}).get("value")
        key = lsn if lsn else ("MISSING_extmetadata" if not em else "NULL_value")
        lic[key] += 1
        detail.append({"title": pg.get("title"), "LicenseShortName": lsn,
                       "UsageTerms": (em.get("UsageTerms") or {}).get("value"),
                       "AttributionRequired": (em.get("AttributionRequired") or {}).get("value"),
                       "CCNonCommercial": (em.get("CCNonCommercial") or {}).get("value"),
                       "mime": ii.get("mime")})
    print("C licenses:", dict(lic))
    for d in detail:
        print("   ", d["title"][:60], "->", d["LicenseShortName"])
    out["license_sample"] = {"status": pc["http_status"], "counts": dict(lic), "detail": detail}

# D) subcategories of Category:Insecta -> ordinal coverage hook
pd = get(S, "subcats_insecta", API,
         params={"action": "query", "list": "categorymembers",
                 "cmtitle": "Category:Insecta", "cmtype": "subcat",
                 "cmlimit": "20", "format": "json", "formatversion": "2"})
subs = [m.get("title") for m in (result(pd, "query/categorymembers") or [])]
print("D Insecta subcats:", len(subs), subs[:12])
out["insecta_subcats"] = {"status": pd["http_status"], "subcats": subs}

# E) retry the File-namespace search once (was rate-limited earlier)
time.sleep(3)
pe = get(S, "search_file_ns_retry", API,
         params={"action": "query", "list": "search",
                 "srsearch": "incategory:\"Category:Coleoptera\" filetype:bitmap",
                 "srnamespace": "6", "srlimit": "5",
                 "format": "json", "formatversion": "2"})
print("E search retry", pe["http_status"], "totalhits:", result(pe, "search-info/totalhits"),
      "| error:", (pe.get("json") or {}).get("error", {}).get("code"))
out["search_retry"] = {"status": pe["http_status"],
                       "totalhits": result(pe, "search-info/totalhits"),
                       "error_code": (pe.get("json") or {}).get("error", {}).get("code"),
                       "snippet": pe["snippet"][:300]}

json.dump(out, open("docs/audit/evidence/wikimedia-summary2.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE wikimedia-summary2.json")
