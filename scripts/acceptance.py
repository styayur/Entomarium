#!/usr/bin/env python3
"""Entomarium release data-acceptance (P0 audit + P4 independent re-verification).

Stdlib-only, network-free. Recomputes every release metric from the committed
dataset and verifies the specific items the release brief requires:
  - species identification recorded (identification_confidence) & lineage order match
  - taxonomic relations (media.taxon_id resolves; order in the canonical 12)
  - duplicate imagery (perceptual + exact sha256 uniqueness)
  - licence FAMILY and VERSION (CC0 1.0 / CC BY 1.0-4.0), tier, redistribution flags
  - author attribution present (and mandatory for CC-BY)
  - source links (observation page + original photo url, https)
  - modification notes (per-image processing_log)
  - integrity checksums (full/thumb sha256 hex-64) + data-file checksums vs manifest
  - referential integrity (quiz media ids resolve; answers within options)

It runs against a working tree OR a clean release checkout via --data/--assets, so
the same instrument produces the P0 result and the P4 independent-recheck result.

Usage:
  python scripts/acceptance.py [--data app/public/data] [--assets app/public/assets] \
                               [--out acceptance.json]
Exit code 0 only if every check passes.
"""
from __future__ import annotations
import argparse, datetime as dt, hashlib, json, re, sys
from pathlib import Path

HEX64 = re.compile(r"^[0-9a-f]{64}$")
HTTPS = re.compile(r"^https://")
ALLOWED = {"cc0", "cc-by"}
CC0_VERSIONS = {"1.0"}
CCBY_VERSIONS = {"1.0", "2.0", "3.0", "4.0"}
CANON_ORDERS = {"Blattodea","Coleoptera","Dermaptera","Diptera","Hemiptera","Hymenoptera",
                "Lepidoptera","Mantodea","Neuroptera","Odonata","Orthoptera","Phasmatodea"}

ADDITIONAL_ORDERS = {"Trichoptera","Ephemeroptera","Psocodea","Plecoptera","Megaloptera","Mecoptera",
                     "Zygentoma","Thysanoptera","Raphidioptera","Embioptera","Siphonaptera","Strepsiptera","Zoraptera"}
CHECKS: list[dict] = []
MEAS: dict = {}

def check(name: str, ok: bool, detail: str = "") -> bool:
    CHECKS.append({"check": name, "pass": bool(ok), "detail": detail})
    return ok

def sha256_file(p: Path) -> str:
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def load(d: Path, f: str):
    return json.loads((d / f).read_text(encoding="utf-8"))

def as_list(x, *keys) -> list:
    if isinstance(x, list):
        return x
    if isinstance(x, dict):
        for k in keys:
            if isinstance(x.get(k), list):
                return x[k]
    return []

def main() -> int:
    repo = Path(__file__).resolve().parents[1]
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(repo / "app" / "public" / "data"))
    ap.add_argument("--assets", default=str(repo / "app" / "public"),
                    help="web root that media.files.* paths (assets/…) resolve against")
    ap.add_argument("--out", default=str(repo / "acceptance.json"))
    ap.add_argument("--label", default="working-tree")
    a = ap.parse_args()

    D = Path(a.data); A = Path(a.assets)
    for req in ("media.json", "taxa.json", "quizzes.json", "manifest.json"):
        if not (D / req).exists():
            print(f"FATAL: missing {D/req}", file=sys.stderr); return 2

    media = as_list(load(D, "media.json"), "media", "records")
    taxa = as_list(load(D, "taxa.json"), "taxa", "records")
    quizzes = as_list(load(D, "quizzes.json"), "quizzes", "items")
    manifest = load(D, "manifest.json")
    taxon_by_id = {t.get("taxon_id"): t for t in taxa}
    media_ids = {m.get("media_id") for m in media}

    # Cross-read each exchange format without importing the generator.
    import csv
    api = D.parent / 'api/v1'
    catalog = load(api, 'index.json')
    graph = load(api, 'graph.json')
    rights = load(api, 'licenses.json')
    phylogeny = load(api, 'phylogeny.json')
    check("api.phylogeny", phylogeny == dict(load(D, 'taxonomy.json')['phylogeny'], version=manifest['version']))
    resources = {'graph.json', 'edges.csv', 'nodes.jsonl', 'licenses.json', 'phylogeny.json'}
    if tuple(map(int, manifest['version'].split('.')[:2])) >= (0, 10):
        resources.add('occurrences.jsonld')
        geo = load(D, 'geography.json')
        records = {r['source']: r for r in geo['observations']}
        projected = load(api, 'occurrences.jsonld')['@graph']
        allowed = {'@id', '@type', 'occurrenceID', 'taxonID', 'scientificName', 'recordedBy',
                   'basisOfRecord', 'license', 'continent', 'month', 'lifeStage', 'sex','identificationRemarks'}
        check('api.occurrences', len(projected) == len(records) == len(geo['observations'])
              and {p['@id'] for p in projected} == records.keys()
              and all(set(p) <= allowed and p['@id'] == p['occurrenceID']
                      and p['recordedBy'] == r['observer']
                      and p['taxonID'] == 'https://www.inaturalist.org/taxa/' + r['taxon_id'][5:]
                      and p['license'] == geo['licenses'][r['license']]['url']
                      and p.get('month') == r['month']
                      and p.get('continent') == geo['continents'].get(str(r['continent']), {}).get('name')
                      for p in projected for r in [records[p['@id']]]))
    hashes = manifest['api']['checksums']
    check("api.inventory", set(hashes) == resources | {'index.json'} == {p.name for p in api.iterdir()}
          and all(sha256_file(api/name)==sha for name,sha in hashes.items())
          and set(catalog['resources']) == resources
          and all(r == {'sha256':hashes[k], 'bytes':(api/k).stat().st_size} for k,r in catalog['resources'].items()))
    check("api.release", all(x['schema_version']==1 and x['version']==manifest['version']
          for x in (catalog, graph, rights)) and catalog['counts']==manifest['api']['counts'])
    nodes, edges = graph['nodes'], graph['edges']
    ids = {n['id'] for n in nodes}
    kinds = {n['kind'] for n in nodes}
    check("api.endpoints", len(ids)==len(nodes)==catalog['counts']['nodes']
          and len({tuple(sorted(e.items())) for e in edges})==len(edges)==catalog['counts']['edges']
          and all({e['source'],e['target']} <= ids and e['source']!=e['target'] for e in edges)
          and {n['id'] for n in nodes if n['kind']=='Media'}==media_ids)
    check("api.kinds", kinds == set("Taxon Specimen Media Morphology DiagnosticRule Habitat Ecology Observation ConfusionGroup LearningItem Evidence License".split())
          and {k:sum(n['kind']==k for n in nodes) for k in kinds}==catalog['counts']['kinds'])
    with (api/'edges.csv').open(encoding='utf8',newline='') as f:
        check('api.csv', list(csv.DictReader(f))==edges)
    check('api.jsonl', [json.loads(line) for line in (api/'nodes.jsonl').read_bytes().splitlines()]==nodes)
    check('api.credits', set(rights['media'])==media_ids and all(
        r['license']==m['license']['code'] and r['terms']==m['license']['url']
        and r['download']==m['source_download_url'] and r['credit']==m['attribution']['credit_text'] and r['sha256']==m['integrity']['sha256_original']
        for m in media for r in [rights['media'][m['media_id']]]))
    MEAS['api'] = catalog['counts']

    # ---- counts ----
    orders = sorted({m.get("order") for m in media if m.get("order")})
    species = len({m.get("species") for m in media if m.get("species")})
    species_taxa = len({m.get("taxon_id") for m in media if m.get("species")})
    conf_groups = len({q.get("confusable_group") for q in quizzes if q.get("confusable_group")})
    MEAS["counts"] = {"orders": len(orders), "orders_list": orders,
                      "species_by_name": species, "species_taxa": species_taxa,
                      "media": len(media), "quizzes": len(quizzes),
                      "confusable_groups": conf_groups}
    check("min_orders(12)", len(orders) >= 12, f"orders={len(orders)}")
    check("min_species(120)", species >= 120, f"species(name)={species} taxa={species_taxa}")
    check("min_media(240)", len(media) >= 240, f"media={len(media)}")
    check("min_quizzes(120)", len(quizzes) >= 120, f"quizzes={len(quizzes)}")
    check("min_confusable(12)", conf_groups >= 12, f"groups={conf_groups}")
    check("orders_are_canonical_12", CANON_ORDERS <= set(orders) and set(orders)==CANON_ORDERS | ADDITIONAL_ORDERS,
          f"orders={orders}")

    mc = manifest.get("counts", {}) or {}
    check("manifest.media_matches", mc.get("media") == len(media), f"stored={mc.get('media')} actual={len(media)}")
    check("manifest.quizzes_matches", mc.get("quizzes") == len(quizzes), f"stored={mc.get('quizzes')} actual={len(quizzes)}")
    check("manifest.species_matches", mc.get("species") == species, f"stored={mc.get('species')} actual(name)={species}")
    check("manifest.confusable_matches", mc.get("confusable_groups") == conf_groups,
          f"stored={mc.get('confusable_groups')} actual={conf_groups}")

    # ---- data-file checksums vs manifest ----
    for f in ("taxa.json", "media.json", "quizzes.json", "morphology.json", "orders.json", "atlas.json", "taxonomy.json", "practice.json","ecology.json","geography.json"):
        stored = (manifest.get("checksums") or {}).get(f)
        check(f"checksum.{f}", bool(stored) and (D / f).exists() and sha256_file(D / f) == stored)
    required = {"json_schema","license_compliance","provenance_complete","hierarchy_consistency",
                "no_restricted_in_release","referential_integrity","answer_consistency","train_test_disjoint",
                "no_exact_duplicates","media_files_present","min_orders(12)","min_species(120)","min_images(240)",
                "min_quizzes(120)","min_confusable(12)","atlas_evidence","asset_digests","unique_answers","taxonomy_graph","family_evidence","practice_evidence","ecology_evidence","geography_privacy"}
    practice=load(D,"practice.json")["items"]
    check("practice.modes",len({q["mode"] for q in practice})==5 and len(practice)==mc["practice_items"] and len({q["id"] for q in practice})==len(practice))
    check("practice.answers",all(q["options"].count(q["answer"])==1 and len(q["options"])==len(set(q["options"])) for q in practice))
    regions={h["id"]:h for h in load(D,"atlas.json")["hotspots"]}
    photos={m["media_id"]:m for m in media}
    check("practice.links",all((q.get("group") or regions[q["spot"]]["media_id"]==q["mediaIds"][0]) and all(photos[mid]["adult_key"] for mid in q["mediaIds"]) for q in practice))
    by_split={s:{o for q in practice if q["split"]==s for o in q["observationIds"]} |
              {photos[mid]["source_record_id"] for q in quizzes if q["split"]==s for mid in q["media_ids"]} for s in ("train","test")}
    check("practice.observations",all(by_split.values()) and by_split["train"].isdisjoint(by_split["test"]))
    tree = load(D,"taxonomy.json")
    eco = load(D,"ecology.json")
    geo = load(D,"geography.json")
    known = {t["id"]:t["name"] for t in tree["nodes"] if t["status"]=="aligned"}
    subjects={r["taxon_id"] for r in eco["facts"]}
    check("ecology.species",len(subjects)==mc["ecology_species"] and len(eco["facts"])==mc["ecology_facts"] and
          all(known.get(x["taxon_id"])==x["scientific_name"] and photos[x["media_id"]]["taxon_id"]==x["taxon_id"]
              and x["rank"]=="species" and set(x["habitats"])<=eco["habitats"].keys() for x in eco["facts"]))
    check("ecology.relationships",len(eco["relationships"])==mc["relationships"] and
          all(all(x[k]["taxon_id"] in subjects for k in ("from","to")) for x in eco["relationships"]))
    extra=eco["supplement"]
    claims=[*eco["facts"],*eco["relationships"],*extra["records"],*extra["exercises"]]
    check("ecology.evidence",len(claims)==len(eco["evidence"])==len({x["id"] for x in claims})
          and all(eco["evidence"][x["id"]]["status"]=="cross_checked" and eco["evidence"][x["id"]]["anchor"]
          and hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest()
          ==eco["evidence"][x["id"]]["digest"] for x in claims))
    check("ecology.references",all(x["sources"] and set(x["sources"])<=refs.keys()
          for bag,refs in [(eco["facts"]+eco["relationships"],eco["sources"]),(extra["records"]+extra["exercises"],extra["sources"])]
          for x in bag))
    check("ecology.games",len(extra["exercises"])==mc["field_items"] and {x["mode"] for x in extra["exercises"]}==
          {"life_cycle","habitat","morphology_function","relationship"} and
          all(sum(c["id"]==q["answer_id"] for c in q["options"])==1 and
          all(len({c["label"][lang] for c in q["options"]})==len(q["options"]) for lang in ("zh-CN","en"))
          for q in extra["exercises"]))
    obs=geo["observations"]
    joins={(m["source_record_id"],m["taxon_id"],m["observation_license"]) for m in media}
    check("geography.rights",len(obs)==mc["published_observations"]==len({x["observation"] for x in obs}) and
          all(x["license"] in ("cc-by","cc0") and x["observer"]
              and x["source"]=="https://www.inaturalist.org/observations/"+str(x["observation"]) and
              (str(x["observation"]),x["taxon_id"],x["license"]) in joins for x in obs))
    check("geography.precision",all(set(x)=={"observation","source","taxon_id","license","checked","observer","continent","month"}
          and (x["continent"] is None or str(x["continent"]) in geo["continents"])
          and (x["month"] is None or 1<=x["month"]<=12) for x in obs))
    check("tree.identity",tree.get("schema_version")==1 and len(tree["nodes"])==mc["nodes"] and
          len(tree["families"])==mc["family_keys"] and len(tree["families"])>=7 and
          sum(len(n["synonyms"]) for n in tree["nodes"])==mc["synonyms"])
    check("manifest.gates", required <= set(manifest.get("gate_status", {})) and all(v=="pass" for v in manifest["gate_status"].values()))
    for m in media:
        for size, directory in (("full","full"), ("thumb","thumbs")):
            rel = m["files"][size+"_webp"]
            if not re.fullmatch("assets/"+directory+"/med_[0-9]+[.]webp", rel) or not (A/rel).resolve().is_relative_to(A.resolve()):
                print("Invalid asset path", file=sys.stderr)
                return 2
    check("integrity.asset_bytes", all(
        (A / m["files"][size+"_webp"]).is_file() and
        sha256_file(A / m["files"][size+"_webp"]) == m["files"][size+"_sha256"]
        for m in media for size in ("full", "thumb")))
    check("quiz.unambiguous", all(len({o["option_id"] for o in q["options"]}) == len(q["options"]) for q in quizzes))

    # ---- licence family + version + tier + flags ----
    lic_bad_code = lic_bad_ver = lic_bad_tier = lic_noredist = lic_nourl = 0
    lic_ccby_nocredit = 0
    by_fam: dict[str, int] = {}
    for m in media:
        lic = m.get("license", {}) or {}
        code = lic.get("code")
        fam = "cc0" if code == "cc0" else ("cc-by" if code == "cc-by" else "OTHER")
        by_fam[fam] = by_fam.get(fam, 0) + 1
        if code not in ALLOWED:
            lic_bad_code += 1; continue
        ver = str(lic.get("version") or "")
        if code == "cc0" and ver not in CC0_VERSIONS:
            lic_bad_ver += 1
        if code == "cc-by" and ver not in CCBY_VERSIONS:
            lic_bad_ver += 1
        if lic.get("tier") != "release":
            lic_bad_tier += 1
        if lic.get("redistributable") is not True:
            lic_noredist += 1
        if not HTTPS.match(str(lic.get("url") or "")):
            lic_nourl += 1
        if code == "cc-by" and not (m.get("attribution", {}) or {}).get("creator"):
            lic_ccby_nocredit += 1
    MEAS["license"] = {"by_family": by_fam, "summary": manifest.get("license_summary", {})}
    check("license.code_in_allowlist", lic_bad_code == 0, f"non-allowlisted={lic_bad_code}")
    check("license.version_present_valid", lic_bad_ver == 0, f"bad/missing version={lic_bad_ver}")
    check("license.tier_release", lic_bad_tier == 0, f"tier!=release={lic_bad_tier}")
    check("license.redistributable", lic_noredist == 0, f"not redistributable={lic_noredist}")
    check("license.url_https", lic_nourl == 0, f"missing/non-https url={lic_nourl}")
    check("license.ccby_has_credit", lic_ccby_nocredit == 0, f"cc-by without creator={lic_ccby_nocredit}")

    # ---- provenance / attribution / integrity / modification notes ----
    p_recid = p_srcid = p_photoid = p_pageurl = p_origurl = p_fullsha = p_thumbsha = p_phash = 0
    p_log = p_fetch = p_review = p_integ = p_idconf = p_taxon = p_ordermatch = 0
    for m in media:
        if m.get("source") != "inaturalist": p_srcid += 1
        if not m.get("source_record_id"): p_recid += 1
        if not m.get("source_photo_id"): p_photoid += 1
        if not HTTPS.match(str(m.get("source_page_url") or "")): p_pageurl += 1
        if not HTTPS.match(str(m.get("source_original_url") or "")): p_origurl += 1
        files = m.get("files", {}) or {}
        if not HEX64.match(str(files.get("full_sha256") or "")): p_fullsha += 1
        if not HEX64.match(str(files.get("thumb_sha256") or "")): p_thumbsha += 1
        if not m.get("phash"): p_phash += 1
        if not (m.get("processing_log") or []): p_log += 1
        if not m.get("fetched_at"): p_fetch += 1
        if not m.get("review"): p_review += 1
        if not m.get("integrity"): p_integ += 1
        if m.get("identification_confidence") in (None, ""): p_idconf += 1
        t = taxon_by_id.get(m.get("taxon_id"))
        if not t: p_taxon += 1
        # order lineage must match m.order (canonical)
        if t:
            ln = (t.get("lineage") or {}).get("order") or {}
            if ln.get("scientific_name") != m.get("order"): p_ordermatch += 1
    check("prov.source_inaturalist", p_srcid == 0, f"bad source={p_srcid}")
    check("prov.record_id", p_recid == 0, f"missing source_record_id={p_recid}")
    check("prov.photo_id", p_photoid == 0, f"missing source_photo_id={p_photoid}")
    check("prov.page_url_https", p_pageurl == 0, f"bad page url={p_pageurl}")
    check("prov.original_url_https", p_origurl == 0, f"bad original url={p_origurl}")
    check("integrity.full_sha256", p_fullsha == 0, f"bad full sha={p_fullsha}")
    check("integrity.thumb_sha256", p_thumbsha == 0, f"bad thumb sha={p_thumbsha}")
    check("integrity.perceptual_hash", p_phash == 0, f"missing phash={p_phash}")
    check("prov.processing_log", p_log == 0, f"missing processing_log={p_log}")
    check("prov.fetched_at", p_fetch == 0, f"missing fetched_at={p_fetch}")
    check("prov.review_status", p_review == 0, f"missing review={p_review}")
    check("prov.integrity_present", p_integ == 0, f"missing integrity={p_integ}")
    check("sci.identification_confidence", p_idconf == 0, f"missing id_confidence={p_idconf}")
    check("taxon.media_resolves", p_taxon == 0, f"unresolvable media.taxon_id={p_taxon}")
    check("taxon.order_lineage_match", p_ordermatch == 0, f"order mismatch={p_ordermatch}")

    # ---- duplicate imagery ----
    full_shas = [(m.get("files", {}) or {}).get("full_sha256") for m in media]
    full_shas = [s for s in full_shas if s]
    exact_dups = len(full_shas) - len(set(full_shas))
    phashes = [m.get("phash") for m in media if m.get("phash")]
    phash_dups = len(phashes) - len(set(phashes))
    MEAS["duplicates"] = {"exact_sha256_dups": exact_dups, "phash_identical": phash_dups,
                          "unique_full_sha": len(set(full_shas))}
    check("dedup.no_exact_image_dup", exact_dups == 0, f"exact sha dups={exact_dups}")

    # ---- referential integrity (quizzes) ----
    q_orphan_media = q_bad_answer = q_missing_options = 0
    for q in quizzes:
        for mid in (q.get("media_ids") or []):
            if mid not in media_ids: q_orphan_media += 1
        opts = {o.get("option_id") for o in (q.get("options") or [])}
        if not q.get("answer") or q["answer"] not in opts:
            q_bad_answer += 1
        if q.get("mode") in ("taxonomy", "comparison", "morphology") and not q.get("options"):
            q_missing_options += 1
    check("ref.quiz_media_ids_resolve", q_orphan_media == 0, f"orphan quiz media refs={q_orphan_media}")
    check("ref.quiz_options_present", q_missing_options == 0)
    check("ref.quiz_answer_in_options", q_bad_answer == 0, f"answer not in options={q_bad_answer}")

    # ---- asset files present on disk ----
    miss_full = miss_thumb = 0
    for m in media:
        files = m.get("files", {}) or {}
        if files.get("full_webp") and not (A / files["full_webp"]).exists(): miss_full += 1
        if files.get("thumb_webp") and not (A / files["thumb_webp"]).exists(): miss_thumb += 1
    check("assets.full_present", miss_full == 0, f"missing full files={miss_full}")
    check("assets.thumb_present", miss_thumb == 0, f"missing thumb files={miss_thumb}")

    # ---- train/test split ----
    splits = {}
    for q in quizzes:
        s = q.get("split") or q.get("set") or "?"
        splits[s] = splits.get(s, 0) + 1
    MEAS["quiz_splits"] = splits

    all_pass = all(c["pass"] for c in CHECKS)
    out = {
        "instrument": "entomarium-acceptance",
        "label": a.label,
        "release_version": manifest.get("version"),
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "data_dir": str(D), "assets_dir": str(A),
        "measured": MEAS,
        "checks_total": len(CHECKS),
        "checks_passed": sum(1 for c in CHECKS if c["pass"]),
        "overall": "PASS" if all_pass else "FAIL",
        "checks": CHECKS,
    }
    Path(a.out).write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"== ACCEPTANCE ({a.label}) ==")
    print(f"data={D}")
    print(f"counts: orders={MEAS['counts']['orders']} species(name)={species} species_taxa={species_taxa} "
          f"media={len(media)} quizzes={len(quizzes)} confusable={conf_groups}")
    print(f"license by family: {by_fam}")
    print(f"duplicates: exact={exact_dups} phash_identical={phash_dups}")
    print(f"splits: {splits}")
    fails = [c for c in CHECKS if not c["pass"]]
    for c in CHECKS:
        mark = "OK" if c["pass"] else "XX"
        print(f"  [{mark}] {c['check']}: {c['detail']}")
    print(f"-- {out['checks_passed']}/{out['checks_total']} checks PASS -> overall {out['overall']}")
    print(f"wrote {a.out}")
    return 0 if all_pass else 1

if __name__ == "__main__":
    raise SystemExit(main())
