import sys, json, collections, time
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "wikimedia_commons"
API = "https://commons.wikimedia.org/w/api.php"
ORDERS = ["Coleoptera", "Lepidoptera", "Hymenoptera", "Diptera", "Hemiptera", "Orthoptera",
          "Odonata", "Blattodea", "Mantodea", "Thysanoptera", "Trichoptera", "Ephemeroptera"]
out = {}

# A) categoryinfo for each order category: files/subcats (PLATFORM-REPORTED direct-file counts)
rows = []
titles = "|".join(f"Category:{o}" for o in ORDERS[:3])
a = get(S, "catinfo_orders_batch1", API,
        params={"action": "query", "prop": "categoryinfo", "titles": titles,
                "format": "json", "formatversion": "2"})
for pg in (result(a, "query/pages") or []):
    ci = pg.get("categoryinfo") or {}
    rows.append({"title": pg.get("title"), "files": ci.get("files"), "subcats": ci.get("subcats")})
print("A", a["http_status"], rows)
time.sleep(2)
b = get(S, "catinfo_orders_batch2", API,
        params={"action": "query", "prop": "categoryinfo",
                "titles": "|".join(f"Category:{o}" for o in ORDERS[3:6]),
                "format": "json", "formatversion": "2"})
for pg in (result(b, "query/pages") or []):
    ci = pg.get("categoryinfo") or {}
    rows.append({"title": pg.get("title"), "files": ci.get("files"), "subcats": ci.get("subcats")})
print("B", b["http_status"], rows[-3:])
time.sleep(2)
c = get(S, "catinfo_orders_batch3", API,
        params={"action": "query", "prop": "categoryinfo",
                "titles": "|".join(f"Category:{o}" for o in ORDERS[6:9]),
                "format": "json", "formatversion": "2"})
for pg in (result(c, "query/pages") or []):
    ci = pg.get("categoryinfo") or {}
    rows.append({"title": pg.get("title"), "files": ci.get("files"), "subcats": ci.get("subcats")})
print("C", c["http_status"], rows[-3:])
time.sleep(2)
d = get(S, "catinfo_orders_batch4", API,
        params={"action": "query", "prop": "categoryinfo",
                "titles": "|".join(f"Category:{o}" for o in ORDERS[9:]),
                "format": "json", "formatversion": "2"})
for pg in (result(d, "query/pages") or []):
    ci = pg.get("categoryinfo") or {}
    rows.append({"title": pg.get("title"), "files": ci.get("files"), "subcats": ci.get("subcats")})
print("D", d["http_status"], rows[-3:])
out["order_categoryinfo"] = {"rows": rows,
                             "note": "direct files only; subcats indicate deeper media trees"}

# E) License mix on a second, different order sample (flies) to test CC-BY-SA dominance
e = get(S, "catmembers_diptera", API,
        params={"action": "query", "list": "categorymembers", "cmtitle": "Category:Diptera",
                "cmtype": "file", "cmlimit": "20", "format": "json", "formatversion": "2"})
ems = [m.get("title") for m in (result(e, "query/categorymembers") or [])]
imgs = [t for t in ems if t.lower().endswith((".jpg", ".jpeg", ".png"))][:10]
print("E Diptera members:", e["http_status"], len(ems), "images:", len(imgs))
lic = collections.Counter()
if imgs:
    f = get(S, "extmetadata_diptera", API,
            params={"action": "query", "prop": "imageinfo", "iiprop": "extmetadata",
                    "iiextmetadatafilter": "LicenseShortName|CCNonCommercial|CCNoDerivs|AttributionRequired",
                    "titles": "|".join(imgs), "format": "json", "formatversion": "2"})
    detail = []
    for pg in (result(f, "query/pages") or []):
        em = ((pg.get("imageinfo") or [{}])[0]).get("extmetadata") or {}
        lsn = (em.get("LicenseShortName") or {}).get("value")
        lic[str(lsn) if lsn else "MISSING"] += 1
        detail.append({"title": pg.get("title")[:70], "LicenseShortName": lsn,
                       "NC": (em.get("CCNonCommercial") or {}).get("value"),
                       "ND": (em.get("CCNoDerivs") or {}).get("value"),
                       "AttrReq": (em.get("AttributionRequired") or {}).get("value")})
    print("   licenses:", dict(lic))
    for x in detail:
        print("   ", x)
    out["diptera_license_sample"] = {"status": f["http_status"], "counts": dict(lic), "detail": detail}
out["diptera_members"] = {"status": e["http_status"], "n": len(ems), "n_images": len(imgs)}

json.dump(out, open("docs/audit/evidence/wikimedia-orders.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("WROTE wikimedia-orders.json")
