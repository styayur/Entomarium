"""Immutable iNaturalist spine, separately versioned Catalogue of Life crosswalk."""
from collections import Counter
from jsonschema import Draft202012Validator
from hashlib import sha256
import json
import re
from .config import DATA
from .release_checks import require, unique

ROOT = DATA / "taxonomy"
RANKS = ("class", "order", "family", "genus", "complex", "species")
ORDERS = {"Lepidoptera","Coleoptera","Hymenoptera","Diptera","Hemiptera","Orthoptera","Odonata","Neuroptera"}


def read(name):
    return json.loads((ROOT / name).read_bytes())


def validate_tree(tree, media):
    nodes = unique(tree["nodes"], "id")
    validator=Draft202012Validator(json.loads((DATA/"schemas/taxonomy.schema.json").read_bytes()))
    for problem in validator.iter_errors(tree):
        raise ValueError("taxonomy schema failure "+str(list(problem.path)))
    require(tree["schema_version"] == 1 and tree["source"] == read("col-source.json"), "taxonomy version")
    require(tree["source"]["license"] == "https://creativecommons.org/licenses/by/4.0/", "external rights")
    seen, counts, accepted = set(), Counter(), set()
    aliases = read("col-synonyms.json")
    matches = {f"inat:{r['inat']}":r for r in (json.loads(l) for l in (ROOT/"col-match.jsonl").read_bytes().splitlines())}
    for tid, n in nodes.items():
        require(n["rank"] in RANKS and n["name"] and re.fullmatch("inat:[0-9]+",tid), "invalid node")
        if n["status"] == "aligned":
            require(n["rank"] == "species" and n["authority"] not in accepted, "duplicate accepted taxon")
            match = matches.get(tid)
            require(match and match["scope"] == "name_and_lineage_match_only" and match["name"] == n["name"]
                    and "COL:"+match["target"]["key"] == n["authority"]
                    and match["target"]["name"] == n.get("accepted"), "unverified accepted name")
            records = aliases.get(match["target"]["key"], [])
            require(records == n.get("synonymRecords") and n["synonyms"] == [row["name"] for row in records],
                    "unverified synonym")
            accepted.add(n["authority"])
        else:
            require(not n["synonyms"] and not n.get("accepted"), "unsupported external assignment")
        path = set()
        while True:
            require(n["id"] not in path, "cycle in tree")
            path.add(n["id"])
            if not n["parent"]:
                require(n["id"] == "inat:47158" and n["rank"]=="class", "invalid root")
                break
            p = nodes.get(n["parent"])
            require(p and RANKS.index(p["rank"]) < RANKS.index(n["rank"]), "unresolved or cyclic ancestry")
            n = p
        seen.update(path)
    for m in media:
        key = m["taxon_id"]
        while key:
            counts[key] += 1
            key = nodes[key]["parent"]
    require(seen == nodes.keys() and all(n["count"] == counts[n["id"]] for n in nodes.values()), "tree coverage")
    photos = unique(media, "media_id")
    for pair in tree.get("genera", []):
        require(len(pair["sources"]) >= 2 and all(s["url"].startswith("https://") for s in pair["sources"]),
                "missing genus sources")
        require(pair["left"]["genus"] != pair["right"]["genus"], "identical branches")
        for side in ("left", "right"):
            arm = pair[side]
            m = photos[arm["media_id"]]
            species = nodes[m["taxon_id"]]
            require(species["rank"] == "species" and nodes[species["parent"]]["name"] == arm["genus"]
                    and species["name"] == arm["species"] and m["family"] == pair["family"]
                    and m["adult_key"] and m["files"]["full_sha256"] == arm["image_sha256"]
                    and all(arm["features"][lang] and pair["limit"][lang] for lang in ("en","zh-CN")),
                    "genus plate evidence mismatch")
    keys = unique(tree["families"], "order")
    require(set(keys) == ORDERS,"incomplete family keys")
    for order,k in keys.items():
        require(k["id"] == "family:"+order.lower() and k["confidence"] == "moderate", "invalid key rank")
        require(k["left"]["family"] != k["right"]["family"], "indistinguishable alternatives")
        require(len(k["sources"]) >= 2 and all(s["title"] and s["url"].startswith("https://") for s in k["sources"]), "missing key references")
        for side in ("left","right"):
            arm = k[side]
            routes = [n for n in nodes.values() if n["rank"]=="family" and n["name"]==arm["family"]]
            require(len(routes)==1 and nodes[routes[0]["parent"]]["name"]==order, "missing family route")
            m = photos[arm["media_id"]]
            require(m["order"] == order and m["family"] == arm["family"] and m["adult_key"]
                    and m["species"] and m["identification_confidence"] == "research_grade"
                    and m["files"]["full_sha256"] == arm["image_sha256"], "unsupported family example")
            require(all(x[lang].strip() for x in (arm["features"],k["limit"]) for lang in ("en","zh-CN")), "missing limits")


def build_tree(taxa, media):
    source = read("col-source.json")
    for file,digest in source["sha256"].items():
        require(sha256((ROOT/file).read_bytes()).hexdigest()==digest, "unreviewed source "+file)
    comparison = unique([json.loads(line) for line in (ROOT/"col-match.jsonl").read_bytes().splitlines()], "inat")
    require(set(comparison)=={int(t["taxon_id"][5:]) for t in taxa if t["rank"]=="species"}, "crosswalk coverage mismatch")
    names = read("col-synonyms.json")
    nodes = {}
    for t in taxa:
        parent = None
        for rank in RANKS:
            if rank not in t["lineage"]:
                continue
            part = t["lineage"][rank]
            tid = part["taxon_id"]
            node = nodes.setdefault(tid, {"id":tid,"name":part["scientific_name"],"rank":rank,
                "parent":parent,"status":"source","synonyms":[],"notes":[],"count":0,
                "reference":"https://www.inaturalist.org/taxa/"+tid[5:]})
            require((node["parent"],node["rank"],node["name"])==(parent,rank,part["scientific_name"]), "conflicting lineage")
            parent = tid
            if tid != t["taxon_id"]:
                continue
            for lang,code in (("zh-CN","zh"),("en","en")):
                common = t.get("common_names",{}).get(lang) or {}
                if common.get("value") and common["value"] != node["name"]:
                    node[code] = common["value"]
            if rank != "species":
                continue
            hit = comparison[int(tid[5:])]
            require(hit["name"] == node["name"] and hit["doi"] == source["doi"], "crosswalk name mismatch")
            node["notes"] = hit["reasons"]
            if hit["scope"] == "review" or t.get("status") == "conflicting":
                node["status"] = "conflicting" if t.get("status") == "conflicting" else "review"
                continue
            target = hit["target"]
            require(hit["scope"]=="name_and_lineage_match_only" and not hit["reasons"] and
                    hit["match"]=="EXACT" and target["status"]=="ACCEPTED" and target["rank"]=="SPECIES"
                    and target["canonicalName"]==node["name"], "weak authority match")
            key = target["key"]
            node.update(status="aligned",accepted=target["name"],authority="COL:"+key,
                        reference="https://www.checklistbank.org/dataset/316165/taxon/"+key)
            node["synonymRecords"] = names.get(key,[])
            for row in node["synonymRecords"]:
                require(row["parent"]==key and row["status"]=="synonym" and row["name"] and row["key"],"invalid synonym")
                node["synonyms"].append(row["name"])
    require(set(names)<={n["authority"][4:] for n in nodes.values() if "authority" in n}, "alias target missing")
    require(len({x["key"] for rows in names.values() for x in rows})==sum(map(len,names.values())), "repeated synonym")
    for m in media:
        key=m["taxon_id"]
        while key:
            nodes[key]["count"] += 1
            key=nodes[key]["parent"]
    result = {"schema_version":1,"source":source,"nodes":list(nodes.values()), "families":read("family-key.json"), "genera":read("genus-key.json")}
    result["phylogeny"] = read("phylogeny.json")
    result["recordViews"] = []
    notes = {}
    photos = {m["media_id"]:m for m in media}
    for row in json.loads((DATA/"review/observations.json").read_bytes()):
        mid = "med:"+str(row["photo"])
        require(mid in photos and mid not in notes and row["full"]==photos[mid]["files"]["full_sha256"]
                and row["view"] in {"dorsal","lateral","ventral","frontal","oblique","uncertain","trace","egg"},
                "invalid or stale image annotation "+mid)
        notes[mid] = {k:v for k,v in row.items() if k in ("view","note","note_en")}
    for hold in json.loads((DATA/"review/stage-holds.json").read_bytes()):
        mid = hold["media"]
        require(not photos[mid]["life_stage"] and not photos[mid]["adult_key"], "stage hold leaked")
        notes.setdefault(mid, {"view":"uncertain"}).update(note=hold["note"], note_en=hold["note_en"])
    result["imageObservations"] = notes
    for entry in json.loads((DATA/"intake/biodiversity-v0.7.json").read_bytes()):
        if entry.get("usage") != "source_lineage":
            continue
        photo = next(m for m in media if m["source_photo_id"] == str(entry["photo"]))
        require(photo["files"]["full_sha256"] == entry["full_sha256"] and photo["life_stage"] == "adult"
                and photo["identification_confidence"] == "research_grade"
                and photo["taxon_id"] == "inat:" + str(entry["taxon"])
                and photo["source_record_id"] == str(entry["observation"])
                and not photo["adult_key"], "invalid record-only view")
        result["recordViews"].append(photo["media_id"])
    validate_tree(result,media)
    return result

