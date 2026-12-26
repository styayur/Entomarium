"""Cross-file gates shared by the builder and offline verifier. No network access."""
from __future__ import annotations
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path

from .licensing.rules import classify_photo_license
from .config import CONFUSABLE_PAIRS, DATA, DERIVED
from .knowledge import ORDER_DIAG
from .inat import photo_extension, photo_size_url


def require(ok, message):
    if not ok:
        raise ValueError(message)


def unique(rows, key):
    index = {r[key]: r for r in rows}
    require(len(index) == len(rows), f"duplicate {key}")
    return index


def validate_release(taxa: list, media: list, quizzes: list, webroot: Path):
    nodes = unique(taxa, "taxon_id")
    photos = unique(media, "media_id")
    unique(media, "source_photo_id")
    unique(quizzes, "quiz_id")
    excluded = json.loads((DERIVED / "adult-exclusions.json").read_bytes())
    extensions = {str(p["photo"]): p.get("file_ext", "jpg") for p in map(
        json.loads, (DATA / "intake" / "photos.jsonl").read_bytes().splitlines())}
    paths, hashes = set(), set()
    parents = {}
    for t in taxa:
        lin = t["lineage"]
        tid = t["taxon_id"]
        require(lin["class"]["taxon_id"] == "inat:47158", f"not Insecta: {tid}")
        require(lin[t["rank"]]["taxon_id"] == tid, f"rank mismatch: {tid}")
        prev, seen = None, set()
        for rank in ("kingdom","phylum","class","order","family","genus","complex","species"):
            if rank not in lin:
                continue
            key = lin[rank]["taxon_id"]
            require(key not in seen, f"ancestry cycle {tid}")
            if prev:
                require(parents.setdefault(key, prev) == prev, f"conflicting parents: {key}")
            seen.add(key)
            prev = key

    for mid, m in photos.items():
        t = nodes[m["taxon_id"]]
        lin = t["lineage"]
        require(m["order"] == lin["order"]["scientific_name"], f"order mismatch: {mid}")
        require(m["species"] == (t["scientific_name"] if t["rank"] == "species" else ""),
                f"unjustified species claim: {mid}")
        require(m.get("family") == lin.get("family", {}).get("scientific_name"), f"family mismatch: {mid}")
        if not m["adult_key"]:
            require("quiz" not in m["review"]["approved_for"], f"invalid adult quiz permission: {mid}")
        else:
            require(mid not in excluded, f"excluded image in adult key: {mid}")
            require(m.get("life_stage") in (None,"adult","teneral"), f"invalid life stage: {mid}")
        require(m["review"]["status"] in ("auto-approved","approved"), f"pending review: {mid}")
        lic = m["license"]
        rule = classify_photo_license(lic["code"])
        require(rule.allowed and lic["version"] == rule.version and lic["url"] == rule.url
                and lic["name"] == rule.name and lic["commercial_use"] and lic["redistributable"]
                and lic["tier"] == "release" and lic.get("verified_at"), f"invalid licence: {mid}")
        a = m["attribution"]
        require(a["required"] == rule.attribution_required and a["creator"].strip()
                and a["credit_text"].strip() and a["creator"].strip().lower() != "no rights reserved",
                f"incomplete attribution: {mid}")
        pid, oid = m["source_photo_id"], m["source_record_id"]
        ext = photo_extension(int(pid), "large", m["source_download_url"])
        require(pid.isdigit() and oid.isdigit() and mid == "med:"+pid
                and ext == extensions.get(pid)
                and m["source_page_url"] == "https://www.inaturalist.org/observations/"+oid
                and m["source_original_url"] == photo_size_url(int(pid), "original", ext),
                f"photo reference mismatch: {mid}")
        for size in ("full","thumb"):
            rel = m["files"][size+"_webp"]
            folder = "thumbs" if size == "thumb" else size
            require(rel == f"assets/{folder}/med_{pid}.webp" and rel not in paths, f"invalid path: {rel}")
            paths.add(rel)
            digest = sha256((webroot / rel).read_bytes()).hexdigest()
            require(digest == m["files"][size+"_sha256"], f"file changed: {rel}")
            if size == "full":
                require(digest not in hashes, f"duplicate image: {rel}")
                hashes.add(digest)
    actual = {p.relative_to(webroot).as_posix() for folder in ("full","thumbs")
              for p in (webroot/"assets"/folder).glob("*.webp")}
    require(actual == paths, f"untracked image files: {sorted(actual-paths)[:4]}")

    sides = defaultdict(set)
    pair_defs = {p['id']: p for p in CONFUSABLE_PAIRS}
    splits = {}
    for q in quizzes:
        qid = q["quiz_id"]
        options = unique(q["options"], "option_id")
        require(q["answer"] in options and q["review"] in ("auto","approved"), f"unreviewed answer: {qid}")
        for lang in ("zh-CN", "en"):
            labels = {o["label"][lang].strip() for o in options.values()}
            require(len(labels) == len(options) and "" not in labels, f"ambiguous {lang} options: {qid}")
        expected = {"order_identify": ("taxonomy",1), "pair_discriminate": ("comparison",1),
                    "trait_select": ("morphology",0)}
        require(expected.get(q["type"]) == (q["mode"],len(q["media_ids"])), f"invalid question shape: {qid}")
        if q["type"] == "trait_select":
            order = qid.removeprefix("q:morph:")
            require(order in ORDER_DIAG and q["evidence"]["answer_rank"] == "order"
                    and options[q["answer"]]["label"] == {"zh-CN": ORDER_DIAG[order]["features_zh"][0],
                                                          "en": ORDER_DIAG[order]["features_en"][0]},
                    f"wrong trait answer: {qid}")
        require((q["type"] == "pair_discriminate") == bool(q.get("confusable_group")),
                f"incorrect comparison group: {qid}")
        for mid in q["media_ids"]:
            m = photos[mid]
            require("quiz" in m["review"]["approved_for"] and m["identification_confidence"] == "research_grade",
                    f"unapproved quiz image: {qid}")
            require(splits.setdefault(m["source_record_id"], q["split"]) == q["split"], f"observation leak: {mid}")
            rank = q["evidence"]["answer_rank"]
            pair = q.get("confusable_group")
            require(rank == "order" or (rank == "family" and pair in ("butterfly_vs_moth","firefly_vs_soldierbeetle")),
                    f"unsupported inference: {qid}")
            require(m[rank] == q["answer"], f"answer conflict: {qid}")
            if pair:
                pairdef = pair_defs[pair]
                same_order = pairdef["left"]["order"] == pairdef["right"]["order"]
                names = {pairdef[k]["name" if same_order else "order"] for k in ("left","right")}
                require(rank == ("family" if same_order else "order"), f"incorrect comparison rank: {qid}")
            else:
                names = set(ORDER_DIAG)
            expected_options = {name: {"zh-CN": ORDER_DIAG[name]["zh"] if rank == "order" else name,
                                       "en": name} for name in names}
            require({k:v["label"] for k,v in options.items()} == expected_options, f"mislabelled answer: {qid}")
            if pair:
                require(m["pair"] == pair, f"pair mismatch: {qid}")
                side = pair_defs[pair][m["pair_side"]]
                lineage = nodes[m["taxon_id"]]["lineage"]
                # This bounded Anisoptera comparison has two reviewed families.
                match = (m["family"] in ("Gomphidae","Libellulidae") if side["name"] == "Anisoptera"
                         else lineage[side["rank"]]["scientific_name"] == side["name"])
                require(match and m["order"] == side["order"], f"wrong comparison side: {qid}")
                sides[pair].add(m["pair_side"])
    require(set(sides) == set(pair_defs), "missing comparison group")
    for pair, present in sides.items():
        require(present == {"left", "right"}, f"incomplete comparison: {pair}")
