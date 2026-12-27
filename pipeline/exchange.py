"""Versioned, self-contained exchange files built from the released JSON projections."""
from __future__ import annotations

from collections import Counter
from hashlib import sha256
from pathlib import Path
import csv
import io
import json
from .graph import build_graph, validate_graph


def encode(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",",":"),
                       allow_nan=False)+"\n").encode("utf8")


def digest(data):
    return sha256(data).hexdigest()


def load_tables(root):
    return {p.stem:json.loads(p.read_bytes()) for p in (root/"data").glob("*.json") if p.name!="manifest.json"}


def rights(tables,version):
    images = {}
    for m in tables["media"]:
        images[m["media_id"]] = {
            "license":m["license"]["code"], "terms":m["license"]["url"],
            "creator":m["attribution"]["creator"], "credit":m["attribution"]["credit_text"],
            "source":m["source_page_url"], "original":m["source_original_url"],
            "download":m["source_download_url"], "changes":m["processing_log"], "sha256":m["integrity"]["sha256_original"]}
    geo = tables["geography"]
    observed = {"obs:"+str(x["observation"]):{"observer":x["observer"],"source":x["source"],
                "license":x["license"],"terms":geo["licenses"][x["license"]]["url"]}
                for x in geo["observations"]}
    return {"schema_version":1,"version":version,
            "project":{"code":"AGPL-3.0","original_prose":"CC-BY-4.0","own_structured_facts":"CC0-1.0"},
            "terms":"Each third-party record keeps its own terms. External citations grant no republication rights.",
            "taxonomy":tables["taxonomy"]["source"],"media":images,
            "observation_changes":geo["evidence"]["changes"],"observations":observed}


def occurrences(tables):
    """Darwin Core terms for cleared observations only. Never reconstruct withheld locations."""
    geo = tables["geography"]
    nodes = {n["id"]: n for n in tables["taxonomy"]["nodes"]}
    media = {}
    for m in tables["media"]:
        media.setdefault(m["source_record_id"], []).append(m)
    result = {}
    for r in geo["observations"]:
        oid = str(r["observation"])
        node = nodes[r["taxon_id"]]
        photos = media[oid]
        if (oid in result or r["license"] not in ("cc-by", "cc0") or not r["observer"]
                or any(m["taxon_id"] != node["id"] or m["source_page_url"] != r["source"]
                       or m["observation_license"] != r["license"] for m in photos)):
            raise ValueError("ambiguous occurrence " + oid)
        entry = {"@id": r["source"], "@type": "dwc:Occurrence", "occurrenceID": r["source"],
                 "basisOfRecord": "HumanObservation", "scientificName": node["name"],
                 "taxonID": "https://www.inaturalist.org/taxa/" + node["id"].split(":")[1],
                 "recordedBy": r["observer"], "license": geo["licenses"][r["license"]]["url"]}
        entry["identificationRemarks"] = ("Source name aligned with the Catalogue of Life snapshot"
            if node["status"]=="aligned" else "Source usage only. Accepted name under review")
        if r["continent"] is not None:
            entry["continent"] = geo["continents"][str(r["continent"])]["name"]
        if r["month"] is not None:
            entry["month"] = r["month"]
        if all(tables["taxonomy"].get("imageObservations",{}).get(m["media_id"],{}).get("view")=="trace"
               for m in photos):
            entry["identificationRemarks"] += ". Trace only. No individual stage or sex inferred."
            result[oid] = entry
            continue
        for field, term in (("life_stage", "lifeStage"), ("sex", "sex")):
            values = {m[field] for m in photos}
            if len(values) != 1:
                raise ValueError("conflicting annotations " + oid)
            if photos[0][field] and not (term=="sex" and photos[0]["life_stage"]=="egg"):
                entry[term] = photos[0][field]
        result[oid] = entry
    return {"@context": {"@vocab": "http://rs.tdwg.org/dwc/terms/", "dwc": "http://rs.tdwg.org/dwc/terms/",
                         "license": "http://purl.org/dc/terms/license"},
            "@graph": [result[k] for k in sorted(result)]}


def exports(tables,version):
    graph = build_graph(tables,version)
    validate_graph(graph)
    output = io.StringIO(newline="")
    writer = csv.writer(output,lineterminator="\n")
    writer.writerow(("source","relation","target"))
    for e in graph["edges"]:
        fields = [e.get(k) for k in ("source","relation","target")]
        if any(not s or s.lstrip().startswith(("=","@","+","-")) for s in fields):
            raise ValueError("unsafe spreadsheet field")
        writer.writerow(fields)
    files = {"nodes.jsonl":b"".join(encode(n) for n in graph["nodes"]),
             "edges.csv":output.getvalue().encode("utf8"),"graph.json":encode(graph),
             "licenses.json":encode(rights(tables,version))}
    if "phylogeny" in tables["taxonomy"]:
        files["phylogeny.json"]=encode(dict(tables["taxonomy"]["phylogeny"],version=version))
    if tuple(map(int, version.split("-")[0].split(".")[:2])) >= (0, 10):
        files["occurrences.jsonld"] = encode(occurrences(tables))
    counts={"nodes":len(graph["nodes"]),"edges":len(graph["edges"]),
            "kinds":dict(Counter(n["kind"] for n in graph["nodes"]))}
    files["index.json"]=encode({"schema_version":1,"version":version,
        "counts":counts, "resources":{k:{"sha256":digest(v),"bytes":len(v)} for k,v in files.items()},
        "tables":{name:"../../data/"+name+".json" for name in tables},
        "manifest":"../../data/manifest.json"})
    index={"schema_version":1,"path":"api/v1/","counts":counts,
           "checksums":{k:digest(v) for k,v in files.items()}}
    return index,files


def write_exchange(root,version):
    index,files=exports(load_tables(root),version)
    target=root/index["path"]
    target.mkdir(exist_ok=True,parents=True)
    for name,content in files.items():
        (target/name).write_bytes(content)
    return index


def verify_exchange(root):
    root=Path(root)
    manifest=json.loads((root/"data/manifest.json").read_bytes())
    tables=load_tables(root)
    expected={p.name:digest(p.read_bytes()) for p in (root/"data").glob("*.json") if p.name!="manifest.json"}
    if expected != manifest["checksums"]:
        raise ValueError("unexpected, missing or altered source table")
    index,files=exports(tables,manifest["version"])
    target=root/index["path"]
    if index!=manifest["api"] or {p.name for p in target.iterdir()}!=set(files):
        raise ValueError("index or API inventory differs")
    for name,content in files.items():
        if (target/name).read_bytes()!=content:
            raise ValueError("exchange file differs: "+name)
    return index["counts"]
