"""Offline admission of reviewed iNaturalist deltas, with optional live recheck.

Raw API responses may include sensitive data. Never serialize them here.
The release consumes only the explicit allowlist of photos.jsonl.
"""
from __future__ import annotations

import datetime as dt
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import config, inat
from .licensing.rules import classify_photo_license
from .validation import quality

ROOT = config.DATA / "intake"
ORDERS = {v["id"]: k for k, v in config.TARGET_ORDERS.items()}
STAGES = {2: "adult", 3: "teneral", 4: "pupa", 5: "nymph", 6: "larva",
          7: "egg", 8: "juvenile", 16: "subimago"}
SEX = {10: "female", 11: "male"}
RANKS = ("kingdom", "phylum", "class", "order", "family", "genus")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def rows(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_bytes().splitlines() if line.strip()]


def index(records, field):
    out = {}
    for row in records:
        key = row[field]
        require(key not in out, f"duplicate {field}={key}")
        out[key] = row
    return out


def project_taxon(t):
    require(t["is_active"] is True and t["provisional"] is False, "inactive or provisional")
    require(t["rank"] in ("species", "complex", "order"), "unsupported rank")
    ancestors = {a["rank"]: [a["id"], a["name"]] for a in t["ancestors"] if a["rank"] in RANKS}
    require(ancestors["class"] == [47158, "Insecta"], "outside Insecta")
    if t["rank"] != "order":
        require(set(ancestors) == set(RANKS) and ancestors["order"][0] in ORDERS,
                "incomplete lineage or order outside teaching scope")
    return {"id": t["id"], "rank": t["rank"], "name": t["name"], "ancestors": ancestors,
            "active": True, "provisional": False,
            "unresolved_flags": t["flag_counts"]["unresolved"]}


def term(obs, field, mapping):
    # Observation annotations are community claims. Do not infer them from a
    # taxon or extend a dissenting annotation to the individual photograph.
    items = [a for a in (obs.get("annotations") or []) if a["controlled_attribute_id"] == field]
    if len(items) != 1:
        return None
    a = items[0]
    if (a["controlled_value_id"] not in mapping or a.get("vote_score", -1) < 0
            or any(v.get("vote_flag") is not True for v in a.get("votes", []))):
        return None
    return a["controlled_value_id"]


def project_photo(obs, pid):
    """Produce the minimum evidence projection. Reject unavailable or changed terms."""
    p = index(obs["photos"], "id").get(pid)
    require(p and not (p["hidden"] or p["flags"] or p["moderator_actions"]), f"hidden/flagged {pid}")
    ext = inat.photo_extension(pid, "square", p["url"])
    require(p["license_code"] in config.ALLOWED_RELEASE_LICENSES, f"restricted photo {pid}")
    require(not (obs["flags"] or obs["spam"] or obs["captive"] or obs["user"]["suspended"]
                 or obs["user"]["spam"]), f"observation flagged {pid}")
    t = obs["taxon"]
    require(obs["quality_grade"] == "research" and obs["community_taxon_id"] == t["id"]
            and t["is_active"] and not t["provisional"], f"unconfirmed taxon {pid}")
    orders = ORDERS.keys() & set(t["ancestor_ids"])
    require(len(orders) == 1, f"order not supported {pid}")
    order = next(iter(orders))
    if obs["num_identification_disagreements"]:
        current = [i["taxon"] for i in obs["identifications"] if i["current"]]
        require(current and all(order in t["ancestor_ids"] for t in current),
                f"order disagreement {pid}")
    allow = obs["license_code"] in config.ALLOWED_RELEASE_LICENSES
    return {"photo": pid, "observation": obs["id"], "license": p["license_code"],
            "credit": p["attribution"], "observer": obs["user"]["login"],
            "observation_license": obs["license_code"], "taxon": t["id"], "name": t["name"],
            "rank": t["rank"], "order": order, "grade": obs["quality_grade"],
            "disagreements": obs["num_identification_disagreements"],
            "stage": term(obs, 1, STAGES) if allow else None,
            "sex": term(obs, 9, SEX) if allow else None,
            **({"file_ext": ext} if ext != "jpg" else {})}


def credit(p):
    observer = p["observer"]
    require(observer and observer.strip() and p["credit"], f"incomplete credit {p['photo']}")
    if p["license"] == "cc0":
        # iNat's CC0 label omits the name. Attribute the public observation
        # account in its actual role, without asserting ownership.
        require(p["credit"] == "no rights reserved", "unexpected CC0 notice")
        return f"iNaturalist observation by @{observer}"
    match = re.fullmatch(r"\(c\) (.+), some rights reserved \(CC BY\)", p["credit"])
    require(p["license"] == "cc-by" and match and match[1].strip(), "missing CC BY creator")
    return match[1].strip()


def merge_lineages(resolved, taxa):
    out = dict(resolved)
    for tid, t in taxa.items():
        require(t["active"] and not t["provisional"] and t["ancestors"]["class"] == [47158, "Insecta"],
                f"invalid lineage {tid}")
        if t["rank"] == "order":
            require(tid in ORDERS, f"unlisted order {tid}")
            continue
        require(t["rank"] in ("species", "complex") and set(t["ancestors"]) == set(RANKS),
                f"invalid rank {tid}")
        lineage = {r: {"taxon_id": f"inat:{a[0]}", "scientific_name": a[1], "rank": r}
                   for r, a in t["ancestors"].items()}
        require(dt.datetime.fromisoformat(t["checked"]).tzinfo, "missing taxon check time")
        record = out.setdefault(str(tid), {"taxon_id": f"inat:{tid}", "rank": t["rank"],
                               "scientific_name": t["name"], "lineage": lineage,
                               "retrieved_at": t["checked"]})
        require(record["taxon_id"] == f"inat:{tid}" and record["rank"] == t["rank"]
                and record["scientific_name"] == t["name"], f"taxon change {tid}")
        for rank, expected in lineage.items():
            got = record["lineage"][rank]
            require(got["taxon_id"] == expected["taxon_id"] and (
                got["scientific_name"] == expected["scientific_name"]
                or (rank == "order" and got["scientific_name"] == ORDERS[t["ancestors"][rank][0]])),
                f"lineage change {tid} {rank}")
    require(set(map(int, out)) == taxa.keys() - ORDERS.keys(), "taxonomy evidence mismatch")
    return out


def check_multiview(links, evidence, media, excluded):
    """Check the frozen v0.3 links without treating two observations as one specimen."""
    seen = set()
    for tid, link in index(links, "taxon").items():
        first = evidence[link["photo"]]
        require(first["taxon"] == tid and first["observation"] == link["observation"]
                and first["name"] == link["name"] and ORDERS[first["order"]] == link["order"]
                and dt.datetime.fromisoformat(link["taxon_checked"]).tzinfo, f"invalid reference {tid}")
        pid = link["candidate"]
        if pid is None:
            require(link["reason"], f"unexplained gap {tid}")
            continue
        p = evidence[pid]
        m = media[str(pid)]
        require(pid != link["photo"] and pid not in seen and p["taxon"] == tid
                and p["observation"] == link["candidate_observation"]
                and link["same_observation"] is (p["observation"] == first["observation"])
                and p.get("file_ext", "jpg") == link["extension"], f"invalid photo link {pid}")
        require(m["review"]["approved_for"] == ["index", "collection"]
                and excluded.get(m["media_id"]), f"unreviewed multiview use {pid}")
        seen.add(pid)


def check_expansion(batch, evidence, taxa, media, excluded):
    """Check the v0.4 collection batch including source ranks omitted from the display tree."""
    pairs = index(batch["pairs"], "taxon")
    orders = index(batch["pairs"], "order")
    paths = index(batch["ancestors"], "id")
    require(batch["schema_version"] == 1 and batch["source"] == "iNaturalist"
            and len(pairs) == len(orders) == 12 and paths.keys() == pairs.keys() | orders.keys(),
            "invalid expansion coverage")
    parents = {}
    for tid, path in paths.items():
        t, chain = taxa[tid], path["nodes"]
        require(t["active"] and not t["provisional"] and t["unresolved_flags"] == 0
                and t["rank"] == ("order" if tid in orders else "species")
                and path["source"] == f"{config.INAT_BASE}/taxa/{tid}", f"unverified taxon {tid}")
        require(chain and chain[0]["id"] == 48460 and tid not in index(chain, "id")
                and all(a["is_active"] for a in chain)
                and {a["rank"]: [a["id"], a["name"]] for a in chain if a["rank"] in RANKS}
                == t["ancestors"], f"source ancestry mismatch {tid}")
        parent = None
        for a in [*chain, t]:
            key = (parent, a["rank"], a["name"])
            require(parents.setdefault(a["id"], key) == key, f"inconsistent source path {tid}")
            parent = a["id"]

    seen, observations = set(), set()
    for tid, pair in pairs.items():
        t, order = taxa[tid], pair["order"]
        photos, ids = pair["photos"], pair["observations"]
        require(pair["order_name"] == ORDERS[order] == taxa[order]["name"]
                and t["ancestors"]["order"] == [order, pair["order_name"]]
                and pair["name"] == t["name"] and pair["family"] == t["ancestors"]["family"]
                and len(photos) == len(ids) == 2 and pair["same_observation"] is (ids[0] == ids[1]),
                f"invalid expansion pair {tid}")
        for pid, oid in zip(photos, ids):
            p, m = evidence[pid], media[str(pid)]
            require(pid not in seen and p["observation"] == oid and p["taxon"] == tid
                    and p["order"] == order and p["stage"] == 2 and p["disagreements"] == 0,
                    f"invalid expansion photo {pid}")
            require(m["review"]["status"] == "approved"
                    and m["review"]["approved_for"] == ["index", "collection"]
                    and excluded.get(m["media_id"]), f"unreviewed expansion use {pid}")
            seen.add(pid)
            observations.add(oid)

    def endpoint(resource, keys):
        return f"{config.INAT_BASE}/{resource}/" + ",".join(map(str, sorted(keys)))

    checks = index(batch["checks"], "url")
    require(checks.keys() == {f"{config.INAT_BASE}/controlled_terms", endpoint("taxa", paths.keys() | {48460}),
                              endpoint("observations", observations)}, "source recheck coverage mismatch")
    names = {}
    for locale, lexicon, field in (("zh-CN", "chinese-simplified", "common_zh"), ("en", "english", "common_en")):
        source = batch["names"][locale]
        values = index(source["records"], "id")
        require(values.keys() == pairs.keys() and source["url"] ==
                endpoint("taxa", pairs) + f"?locale={locale}&all_names=true", "name lookup mismatch")
        for tid, item in values.items():
            require(item["rank"] == "species" and item["name"] == taxa[tid]["name"], f"name mismatch {tid}")
            value = item["preferred"]
            if value:
                require(any(n["is_valid"] and n["locale"] == locale and n["lexicon"] == lexicon
                            and n["name"] == value for n in item["names"]), f"unsupported common name {tid}")
                names.setdefault(str(tid), {})[field] = value
    for receipt in [*checks.values(), *batch["names"].values()]:
        require(dt.datetime.fromisoformat(receipt["checked"]).tzinfo
                and re.fullmatch("[0-9a-f]{64}", receipt["sha256"]), "invalid source receipt")
    return names


def validate_replacements(history, evidence, media, excluded):
    retired = index(history["withdrawn"], "photo")
    for previous, entry in retired.items():
        require(entry.get("reason") and entry.get("since"), f"missing withdrawal reason {previous}")
        current = entry.get("replacement")
        if current is None:
            continue
        old, new = evidence[previous], evidence[current]
        require(current not in retired and new["checked"] > old["checked"]
                and all(old[k] == new[k] for k in ("observation","observer","taxon","name","rank","order"))
                and new["sha256_large"] != old["sha256_large"]
                and media[str(current)]["review"]["approved_for"] == ["index","collection"]
                and excluded.get(f"med:{current}"), f"invalid replacement {previous}")


def apply(media: list[dict], resolved: dict) -> tuple[list[dict], dict]:
    """Validate the frozen snapshot against legacy records and all new bytes."""
    taxa = index(rows(ROOT / "taxa.jsonl"), "id")
    resolved = merge_lineages(resolved, taxa)
    evidence = index(rows(ROOT / "photos.jsonl"), "photo")
    additions = rows(ROOT / "additions.jsonl")
    legacy = {m["media_id"] for m in media}
    quarantine = json.loads((ROOT / "quarantine.json").read_bytes())
    denied = {q["photo"] for q in quarantine["excluded"]}
    withdrawn = {r["photo"] for r in quarantine["withdrawn"]}
    stage_holds = index(json.loads((config.DATA/"review/stage-holds.json").read_bytes()), "media")
    traces = {r["photo"] for r in json.loads((config.DATA/"review/observations.json").read_bytes())
              if r["view"] == "trace"}
    require(withdrawn <= evidence.keys(), "missing withdrawal history")
    disputes = set(quarantine["order_only"])
    require(not denied.intersection(evidence), "quarantined media")
    require(disputes == {pid for pid, p in evidence.items() if p["disagreements"]},
            "unreviewed disagreement")
    all_media = [*media, *additions]
    by_id = index(all_media, "source_photo_id")
    require(set(map(int, by_id)) == evidence.keys(), "evidence/media set mismatch")
    excluded = json.loads((config.DERIVED / "adult-exclusions.json").read_bytes())
    check_multiview(json.loads((ROOT / "multiview-v0.3.json").read_bytes()), evidence, by_id, excluded)
    names = check_expansion(json.loads((ROOT / "expansion-v0.4.json").read_bytes()),
                            evidence, taxa, by_id, excluded)
    validate_replacements(quarantine, evidence, by_id, excluded)
    for tid, labels in names.items():
        resolved[tid] = {**resolved[tid], **labels}
    for hold in quarantine["withheld_names"]:
        tid, field = hold["taxon"], hold["field"]
        require(field in ("common_zh","common_en") and resolved[tid].get(field) == hold["value"]
                and hold["reason"], f"unexpected withheld name {tid}")
        resolved[tid] = {**resolved[tid], field: None}
    output, phashes, original, files = [], [], set(), []
    for m in all_media:
        pid = int(m["source_photo_id"])
        p = evidence[pid]
        oid = p["observation"]
        ext = p.get("file_ext", "jpg")
        t = taxa[p["taxon"]]
        require(p["grade"] == "research" and (p["name"], p["rank"]) == (t["name"], t["rank"])
                and p["order"] == t["ancestors"]["order"][0]
                and m["order"] == ORDERS[p["order"]] and m["species"] == p["name"]
                and m["taxon_id"] == f"inat:{p['taxon']}", f"identity conflict {pid}")
        require(m["media_id"] == f"med:{pid}" and m["source"] == "inaturalist"
                and m["source_record_id"] == str(oid)
                and m["source_page_url"] == f"https://www.inaturalist.org/observations/{oid}"
                and m["source_original_url"] == inat.photo_size_url(pid, "original", ext),
                f"source conflict {pid}")
        dec = classify_photo_license(p["license"])
        require(dec.allowed and m["license"] == dec.to_dict()
                and m["attribution"]["credit_text"] == p["credit"], f"license drift {pid}")
        new = m["media_id"] not in legacy
        allowed = p["observation_license"] in config.ALLOWED_RELEASE_LICENSES
        require(allowed or (not new and p["stage"] is None and p["sex"] is None),
                f"restricted observation {oid}")
        require(p["stage"] in (None, *STAGES) and p["sex"] in (None, *SEX),
                f"unknown controlled term {oid}")
        require(not new or (p["rank"] == "species" and not p["disagreements"]),
                f"unresolved new identification {pid}")
        require(dt.datetime.fromisoformat(p["checked"]).tzinfo, "missing check time")
        sha = m["integrity"]["sha256_original"]
        require(sha == p["sha256_large"] and sha not in original
                and re.fullmatch("[0-9a-f]{16}", m["phash"])
                and quality.is_near_duplicate(m["phash"], phashes) is None, f"duplicate or altered {pid}")
        phashes.append(m["phash"])
        original.add(sha)
        if pid in withdrawn:
            require(not any((config.APP_ASSETS / d / f"med_{pid}.webp").exists() for d in ("thumbs","full")),
                    f"withdrawn file in web root: {pid}")
            continue
        for size, directory in [("thumb", "thumbs"), ("full", "full")]:
            filename = f"med_{pid}.webp"
            path = config.APP_ASSETS / directory / filename
            require(m["files"][size + "_webp"] == f"assets/{directory}/{filename}",
                    f"wrong {size} path {pid}")
            files.append((path, m["files"][size + "_sha256"]))
        name = credit(p)
        row = dict(m, license=dict(m["license"], verified_at=p["checked"]),
                   attribution={"creator": name, "required": dec.attribution_required,
                                "credit_text": p["credit"] if dec.attribution_required else f"{name} · CC0"},
                   source_download_url=inat.photo_size_url(pid, "large", ext),
                   life_stage=STAGES.get(p["stage"]), sex=SEX.get(p["sex"]),
                   observation_license=p["observation_license"],
                   annotation_source=f"{config.INAT_BASE}/observations/{oid}"
                   if p["stage"] or p["sex"] else None)
        if m["media_id"] in stage_holds:
            hold = stage_holds.pop(m["media_id"])
            require(row["life_stage"] == hold.get("reported","adult") and hold["source"] == m["source_page_url"]
                    and hold["full"] == m["files"]["full_sha256"] and excluded.get(m["media_id"])
                    and hold["reference"].startswith("https://"), "stale stage review")
            row["life_stage"] = None
        if pid in traces:
            require(m["media_id"] in excluded, "trace in adult key")
            row.update(life_stage=None, sex=None)
        elif row["life_stage"] == "egg":
            # Sex annotations may refer to the accompanying adult.
            row["sex"] = None
        if pid in disputes:
            row.update(taxon_id=f"inat:{p['order']}", species="", identification_confidence="order_only")
        elif p["rank"] == "complex":
            row.update(species="", identification_confidence="species_unconfirmed")
        output.append(row)
    require(not stage_holds, "unknown image in stage review")
    def verify(item):
        path, sha = item
        require(quality.sha256_bytes(path.read_bytes()) == sha, f"altered file {path.name}")

    with ThreadPoolExecutor(max_workers=8) as pool:
        for _ in pool.map(verify, files):
            pass
    return output, resolved
