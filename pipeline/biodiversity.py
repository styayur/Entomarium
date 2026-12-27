"""Bounded discovery and reconciliation. A candidate never grants publication rights."""
from __future__ import annotations
import argparse
import json
from urllib.parse import urlencode
from pathlib import Path
from . import config, intake
from .intake_stage import Session, stage

CC0 = "https://creativecommons.org/publicdomain/zero/1.0/"
BY = "https://creativecommons.org/licenses/by/4.0/"


def canonical(url):
    value = (url or "").strip().replace("http://creativecommons.org/", "https://creativecommons.org/").removesuffix("legalcode")
    return value + "/" if value + "/" in (CC0, BY) else value


def candidate(source, page, url, license_url, creator, record_license=None):
    rights = canonical(license_url)
    clear = (rights in (CC0, BY) and (record_license is None or canonical(record_license) in (CC0, BY))
             and bool(creator) and str(url).startswith("https://") and str(page).startswith("https://"))
    return dict(source=source, page=page, url=url, license=rights, record_license=record_license,
                creator=creator, decision="review" if clear else "hold")


def commons(session, name):
    query = dict(action="query", generator="search", gsrsearch=name, gsrnamespace=6,
                 gsrlimit=10, prop="imageinfo", iiprop="url|extmetadata", format="json")
    data = session.get("https://commons.wikimedia.org/w/api.php?" + urlencode(query)).json()
    if "error" in data or not data.get("query",{}).get("pages"):
        query = dict(action="query", generator="categorymembers", gcmtitle="Category:"+name,
                     gcmnamespace=6, gcmlimit=30, prop="imageinfo", iiprop="url|extmetadata", format="json")
        data = session.get("https://commons.wikimedia.org/w/api.php?" + urlencode(query)).json()
    intake.require("error" not in data, str(data.get("error", {}).get("info", "Commons query rejected")))
    for page in data.get("query", {}).get("pages", {}).values():
        for info in page.get("imageinfo", []):
            meta = info.get("extmetadata", {})
            # Never render remote HTML from Artist, Credit or description fields.
            yield candidate("Commons", info.get("descriptionurl"), info.get("url"),
                            meta.get("LicenseUrl", {}).get("value"), meta.get("Artist", {}).get("value"))


def occurrences(session, name, smithsonian=False):
    args = dict(scientificName=name, mediaType="StillImage", limit=25)
    if smithsonian:
        args.update(institutionCode="USNM", datasetKey="821cc27a-e3bb-4bc5-ac34-89ada245069d")
    data = session.get("https://api.gbif.org/v1/occurrence/search?" + urlencode(args)).json()
    for record in data["results"]:
        if smithsonian and record.get("institutionCode") != "USNM":
            continue
        for media in record.get("media", []):
            if media.get("type") != "StillImage":
                continue
            row = candidate("USNM via GBIF" if smithsonian else "GBIF",
                            "https://www.gbif.org/occurrence/" + str(record["key"]), media.get("identifier"),
                            media.get("license"), media.get("creator") or media.get("rightsHolder"),
                            record.get("license") or "")
            if smithsonian and row["license"] != CC0:
                row["decision"] = "hold"
            yield row


def catalogue(session):
    source = json.loads((config.RELEASE_TAXA / "col-source.json").read_bytes())
    registry = session.get("https://api.gbif.org/v1/dataset/" + source["dataset"]).json()
    intake.require(registry["doi"] == source["doi"] and registry["key"] == source["dataset"]
                   and canonical(registry["license"]) == source["license"], "catalogue version or licence changed")
    return source


def align(session, taxon, source=None):
    source = source or catalogue(session)
    params = {"scientificName": taxon["name"], "checklistKey": source["dataset"], "rank": "SPECIES",
              "class": "Insecta", "verbose": "true"}
    url = source["source"] + "?" + urlencode(params)
    match = session.get(url).json()
    usage = match.get("usage", {})
    lineage = {n["rank"].lower(): n["name"] for n in match.get("classification", [])}
    exact = (match["diagnostics"]["matchType"] == "EXACT" and usage.get("status") == "ACCEPTED"
             and usage.get("rank") == "SPECIES" and usage.get("canonicalName") == taxon["name"]
             and not taxon["unresolved_flags"] and not match.get("alternatives")
             and all(lineage.get(rank) == v[1] for rank,v in taxon["ancestors"].items()))
    return dict(url=url, doi=source["doi"], license=source["license"], name=taxon["name"],
                classification=lineage, usage=usage, exact=exact)


def discover(session, tid, stage_id=None):
    query = dict(taxon_id=tid, quality_grade="research", license="cc0,cc-by", photo_license="cc0,cc-by",
                 photos="true", per_page=60, order_by="votes")
    if stage_id:
        query.update(term_id=1, term_value_id=stage_id)
    results = session.get(config.INAT_BASE + "/observations?" + urlencode(query)).json()["results"]
    for obs in results:
        if obs["taxon"]["rank"] != "species" or obs["num_identification_disagreements"]:
            continue
        for image in obs["photos"]:
            try:
                p = intake.project_photo(obs, image["id"])
            except (ValueError, KeyError):
                continue
            if p["observation_license"] in config.ALLOWED_RELEASE_LICENSES and (not stage_id or p["stage"] == stage_id):
                yield {"observation":p["observation"], "photo":p["photo"]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=["inat","gbif","smithsonian","commons","col","stage"])
    parser.add_argument("terms", nargs="+", help="Species names, iNat taxon IDs or one JSONL plan")
    parser.add_argument("--stage-id", type=int, choices=intake.STAGES)
    args = parser.parse_args()
    session = Session()
    if args.source == "stage":
        intake.require(len(args.terms) == 1, "supply one plan")
        return stage(session, Path(args.terms[0]))
    intake.require(len(args.terms) <= 40, "limit batches to 40 queries")
    seen = {p["photo"] for p in intake.rows(intake.ROOT / "photos.jsonl")}
    seen.update(p["photo"] for p in json.loads((intake.ROOT/"quarantine.json").read_bytes())["excluded"])
    for term in args.terms:
        if args.source == "inat":
            rows = discover(session, int(term), args.stage_id)
        elif args.source == "col":
            rows = [align(session,intake.project_taxon(next(session.records("taxa",[int(term)]))))]
        elif args.source == "commons":
            rows = commons(session,term)
        else:
            rows = occurrences(session,term,args.source == "smithsonian")
        for row in rows:
            if "photo" in row:
                if row["photo"] in seen:
                    continue
                seen.add(row["photo"])
            print(json.dumps(row,ensure_ascii=False))


if __name__ == "__main__":
    main()
