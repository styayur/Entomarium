"""Offline proposal triage and review drift checks. No command promotes a submission."""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from . import config, intake, inat
from .intake import index, require, rows
from .licensing.rules import classify_photo_license
from .validation.quality import is_near_duplicate


PUBLIC = config.ROOT / "app/public"
REVIEW = config.DATA / "review"
LOCALES = {"zh-CN", "en"}


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def fingerprint(obj):
    return digest(json.dumps(obj, ensure_ascii=False, sort_keys=True,
                             separators=(",", ":"), allow_nan=False).encode())


def fields(obj, names):
    require(isinstance(obj, dict) and set(obj) == set(names), "missing or unexpected fields")


def _object(pairs):
    require(len(pairs) == len(dict(pairs)), "duplicate JSON key")
    return dict(pairs)


def submission(path):
    with path.open("rb") as fh:
        raw = fh.read(32769)
    require(len(raw) <= 32768, "intake accepts up to 32 KiB of UTF-8 JSON")
    return json.loads(raw.decode("utf-8-sig"), object_pairs_hook=_object)


def read(path):
    return json.loads(path.read_bytes())


def text(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 2000, "missing or long text")


def citation(url):
    text(url)
    parts = urlsplit(url)
    require(parts.scheme == "https" and parts.hostname and "@" not in parts.netloc
            and not re.search(r"[\s\\]", url), "expected an HTTPS citation")


def dated(value):
    text(value)
    require(dt.date.fromisoformat(value) <= dt.datetime.now(dt.timezone.utc).date(), "future review date")


def active_assets(media, evidence, history, credits):
    """Accounting check independent of the frozen intake and normalizer."""
    retired = index(history["withdrawn"], "photo")
    excluded = index(history["excluded"], "photo")
    photos = index(evidence, "photo")
    active = index(media, "media_id")
    notices = index(credits["images"], "media_id")
    blocked = set(retired) | set(excluded)
    require(retired.keys() <= photos.keys() and not photos.keys() & excluded.keys(),
            "missing retirement history or excluded input")
    require(active.keys() == notices.keys() == {f"med:{p}" for p in photos if p not in blocked},
            "public inventory, retirement register and credits disagree")
    for pid, entry in retired.items():
        text(entry["reason"])
        text(entry["since"])
        if "replacement" in entry:
            new = entry["replacement"]
            require(new in photos and new not in blocked
                    and all(photos[pid][k] == photos[new][k] for k in ("taxon", "observation", "observer")),
                    "replacement changes or loses source identity")
    for mid, photo in active.items():
        src = photos[int(photo["source_photo_id"])]
        credit = intake.credit(src)
        rule = classify_photo_license(src["license"])
        require(rule.allowed and photo["license"] == dict(rule.to_dict(), verified_at=src["checked"])
                and mid == f"med:{src['photo']}" and str(src["observation"]) == photo["source_record_id"]
                and photo["observation_license"] == src["observation_license"]
                and photo["integrity"]["sha256_original"] == src["sha256_large"]
                and credit == photo["attribution"]["creator"] == notices[mid]["creator"],
                "rights, source or attribution drift")
    return blocked


def references(doc, identifiers, path=""):
    """Find exact typed values. Narrative withdrawal notes are not active references."""
    if isinstance(doc, dict):
        for key, value in doc.items():
            child = path + "/" + key.replace("~", "~0").replace("/", "~1")
            if key in identifiers:
                yield child
            yield from references(value, identifiers, child)
    elif isinstance(doc, list):
        for i, value in enumerate(doc):
            yield from references(value, identifiers, path + "/" + str(i))
    elif isinstance(doc, str):
        if doc in identifiers or ("spot." in doc and "med:" + doc.split("spot.")[-1].split(".")[0] in identifiers):
            yield path


def keys_for(pid):
    return {f"med:{pid}", f"assets/thumbs/med_{pid}.webp", f"assets/full/med_{pid}.webp"}


def public_json():
    # Bundled teaching references travel inside JS and are not data URLs.
    for filename in ("viewpoints.json", "transfer-v1.json"):
        yield "bundle/" + filename, read(REVIEW / filename)
    for filename in ("character-matrix.json", "knowledge.json", "scientia-keys.json", "ecology-context.json",
                     "museum.json", "plates.json", "visual-index.json", "family-evidence.json"):
        yield "bundle/" + filename, read(config.DATA / "morphology" / filename)
    for parent in (PUBLIC / "data", PUBLIC / "api/v1"):
        for path in sorted([*parent.rglob("*.json"), *parent.rglob("*.jsonld")]):
            yield path.relative_to(PUBLIC).as_posix(), read(path)


def impact(mid):
    require(isinstance(mid, str) and re.fullmatch(r"med:[1-9][0-9]*", mid), "expected med:<id>")
    pid = int(mid[4:])
    photo = index(rows(intake.ROOT / "photos.jsonl"), "photo").get(pid)
    require(photo, "unknown source photo")
    history = read(intake.ROOT / "quarantine.json")
    retired = index(history["withdrawn"], "photo").get(pid)
    targets = keys_for(pid)
    refs = {name: result for name, obj in public_json() if (result := list(references(obj, targets)))}
    linked = PUBLIC / "api/v1/occurrences.jsonld"
    if linked.exists() and not retired:
        url = f"https://www.inaturalist.org/observations/{photo['observation']}"
        paths = list(references(read(linked), {url}))
        if paths:
            refs["api/v1/occurrences.jsonld"] = paths
    notices = read(config.ROOT / "ATTRIBUTIONS.json")
    return {"media_id": mid, "observation": photo["observation"], "taxon_id": f"inat:{photo['taxon']}",
            "retirement": retired, "public_references": refs,
            "attributed": any(m["media_id"] == mid for m in notices["images"]),
            "present_files": sorted(x for x in targets if x.startswith("assets/") and (PUBLIC / x).exists())}


def snapshot():
    manifest = read(PUBLIC / "data/manifest.json")
    rights = read(intake.ROOT / "quarantine.json")
    attributed = read(config.ROOT / "ATTRIBUTIONS.json")
    evidence = rows(intake.ROOT / "photos.jsonl")
    media = read(PUBLIC / "data/media.json")
    blocked = active_assets(media, evidence, rights, attributed)
    names = index(read(PUBLIC / "data/taxa.json"), "taxon_id")
    for hold in rights["withheld_names"]:
        tid = "inat:" + hold["taxon"]
        key, value = hold["field"], hold["value"]
        locale = {"common_zh": "zh-CN", "common_en": "en"}[key]
        require(names[tid]["common_names"].get(locale, {}).get("value") != value
                and all(m.get(key) != value for m in media if m["taxon_id"] == tid),
                "held community label reappeared")
    forbidden = set().union(*(keys_for(pid) for pid in blocked))
    require(not any((PUBLIC / p).exists() for p in forbidden if p.startswith("assets/")),
            "withdrawn derivative still served")
    docs = {}
    for name, payload in public_json():
        path = next(references(payload, forbidden), None)
        require(path is None, f"withdrawn reference in {name} at {path}")
        docs[name] = fingerprint(payload)
    for file, sha in manifest["checksums"].items():
        require(Path(file).name == file and "data/" + file in docs
                and digest((PUBLIC / "data" / file).read_bytes()) == sha, "manifest drift")
    require(manifest["version"] == config.VERSION == attributed["version"], "mixed snapshot versions")
    return {"schema_version": 1, "version": config.VERSION, "sha256": docs,
            "original_evidence": fingerprint(evidence), "rights_register": fingerprint(rights),
            "attributions": fingerprint(attributed)}


def verify_snapshot(current, locked):
    require(current == locked,
            "reviewed snapshot changed. Inspect differences and record a fresh review")
    return {"version": current["version"], "snapshot_sha256": fingerprint(current), "matches": True}


def audit():
    return verify_snapshot(snapshot(), read(REVIEW / "corpus.lock.json"))


def staged_specimen(proposal, folder):
    """Bind claimed identity and both rights layers to the intake collector's local output."""
    root = folder.resolve(strict=True)
    require(root.parent == (config.CACHE / "staged").resolve(), "expected a staged intake directory")
    pid = proposal["photo"]
    src = index(rows(root / "photos.jsonl"), "photo")[pid]
    media = index(rows(root / "additions.jsonl"), "source_photo_id")[str(pid)]
    taxon = index(rows(root / "taxa.jsonl"), "id")[src["taxon"]]
    require(src["observation"] == proposal["observation"] and src["license"] == proposal["photo_license"]
            and src["observation_license"] == proposal["observation_license"]
            and intake.credit(src) == proposal["creator"] and src["grade"] == "research"
            and src["rank"] == taxon["rank"] == "species" and not src["disagreements"]
            and "inat:" + str(src["taxon"]) == proposal["taxon"] == media["taxon_id"]
            and src["name"] == taxon["name"] == proposal["scientific_name"] == media["species"]
            and taxon["active"] and not taxon["provisional"] and not taxon["unresolved_flags"]
            and taxon["ancestors"]["class"] == [47158, "Insecta"]
            and taxon["ancestors"]["order"][0] == src["order"]
            and intake.ORDERS[src["order"]] == media["order"], "source, rights or taxon mismatch")
    rule = classify_photo_license(src["license"])
    require(rule.allowed and media["license"] == rule.to_dict()
            and media["media_id"] == f"med:{pid}" and media["source_record_id"] == str(src["observation"])
            and media["source_page_url"] == proposal["source"]
            and media["source_original_url"] == inat.photo_size_url(pid, "original", src.get("file_ext", "jpg"))
            and media["attribution"]["creator"] == proposal["creator"]
            and media["attribution"]["credit_text"] == src["credit"]
            and media["review"]["approved_for"] == ["index", "collection"]
            and media["integrity"]["sha256_original"] == src["sha256_large"]
            and re.fullmatch("[a-f0-9]{64}", src["sha256_large"]), "invalid intake output")
    prior = rows(config.DERIVED / "media.jsonl") + rows(intake.ROOT / "additions.jsonl")
    require(re.fullmatch("[0-9a-f]{16}", media["phash"])
            and src["sha256_large"] not in {m["integrity"]["sha256_original"] for m in prior}
            and is_near_duplicate(media["phash"], [m["phash"] for m in prior]) is None, "duplicate photo")
    for size, child in (("thumb", "thumbs"), ("full", "full")):
        rel = media["files"][size + "_webp"]
        require(rel == f"assets/{child}/med_{pid}.webp" and (root / rel).resolve().is_relative_to(root)
                and digest((root / rel).read_bytes()) == media["files"][size + "_sha256"],
                "changed or missing derivative")
    return fingerprint([src, media, taxon])


def inspect(doc, staged=None):
    """Strict envelope, no free-form verdicts, credentials, uploads or automatic downloads."""
    require(isinstance(doc, dict) and type(doc.get("schema_version")) is int
            and doc["schema_version"] == 1, "unsupported submission")
    kind = doc.get("kind")
    common = {"schema_version", "kind", "source"}
    require(staged is None or kind == "specimen", "staging applies only to specimens")
    citation(doc.get("source"))
    record = {"schema_version": 1, "kind": kind, "state": "pending", "proposal_sha256": fingerprint(doc)}
    if kind == "specimen":
        fields(doc, common | {"observation", "photo", "taxon", "scientific_name", "creator",
                              "photo_license", "observation_license"})
        for field in ("observation", "photo"):
            require(type(doc[field]) is int and 0 < doc[field] < 10**15, "invalid ID")
        text(doc["creator"])
        text(doc["scientific_name"])
        require(re.fullmatch(r"inat:[1-9]\d*", doc["taxon"])
                and doc["source"] == f"https://www.inaturalist.org/observations/{doc['observation']}",
                "source ID mismatch")
        require(doc["photo_license"] in config.ALLOWED_RELEASE_LICENSES
                and doc["observation_license"] in config.ALLOWED_RELEASE_LICENSES, "restricted rights")
        known = {p["photo"] for p in rows(intake.ROOT / "photos.jsonl")}
        blocked = {p["photo"] for p in read(intake.ROOT / "quarantine.json")["excluded"]}
        require(doc["photo"] not in known | blocked, "previously seen, withdrawn or excluded photo")
        record["collection_plan"] = {field: doc[field] for field in ("photo", "observation")}
        if staged:
            record["staged_sha256"] = staged_specimen(doc, staged)
    elif kind == "taxonomy":
        fields(doc, common | {"taxon", "current_name", "rank", "proposal", "authority_version",
                              "locator", "competing_evidence"})
        node = index(read(PUBLIC / "data/taxonomy.json")["nodes"], "id").get(doc["taxon"])
        require(node and (node["name"], node["rank"]) == (doc["current_name"], doc["rank"]),
                "unknown or stale taxon")
        for field in ("proposal", "authority_version", "locator", "competing_evidence"):
            text(doc[field])
        require(doc["proposal"].strip() != node["name"], "unchanged taxon")
    elif kind == "morphology":
        localized = {"name", "definition", "scope", "limit", "positive", "negative"}
        fields(doc, common | localized | {"media_id", "trait_id", "full_sha256", "x", "y", "r", "locator"})
        text(doc["locator"])
        require(re.fullmatch(r"[a-z][a-z0-9_.-]*", doc["trait_id"]), "invalid trait ID")
        photo = index(read(PUBLIC / "data/media.json"), "media_id").get(doc["media_id"])
        require(photo and doc["full_sha256"] == photo["files"]["full_sha256"]
                == digest((PUBLIC / photo["files"]["full_webp"]).read_bytes()), "stale photograph")
        for field in localized:
            fields(doc[field], LOCALES)
            for value in doc[field].values():
                text(value)
        for lang in LOCALES:
            require(doc["positive"][lang].strip() != doc["negative"][lang].strip(), "conflicting examples")
        for key in ("x", "y", "r"):
            require(type(doc[key]) in (int, float) and 0 < doc[key] < (.5 if key == "r" else 1),
                    "invalid marker")
        atlas = read(PUBLIC / "data/atlas.json")
        require(not any(h["trait_id"] == doc["trait_id"] and h["media_id"] == doc["media_id"]
                        for h in atlas["hotspots"]), "duplicate annotation")
        existing = index(atlas["traits"], "id").get(doc["trait_id"])
        if existing:
            require(all(existing[k] == doc[k] for k in localized), "existing trait changed")
    elif kind == "rights":
        fields(doc, common | {"media_id", "action"})
        require(doc["action"] in ("credit", "licence", "withdraw"), "invalid rights action")
        record["impact"] = impact(doc["media_id"])
    else:
        raise ValueError("unsupported contribution type")
    return record


def crosscheck(doc, note, staged=None):
    """Bind a review note to this exact submission and snapshot. Never authenticate a reviewer."""
    record = inspect(doc, staged)
    fields(note, {"submission_sha256", "snapshot_sha256", "method", "date", "outcome",
                  "source_check", "scope_check", "rights_check", "uncertainties"})
    require(note["submission_sha256"] == fingerprint(record)
            and note["snapshot_sha256"] == fingerprint(snapshot()), "stale review")
    require(note["method"] in ("independent-agent", "independent-human")
            and note["outcome"] in ("recommend", "hold", "reject"), "invalid review note")
    dated(note["date"])
    for field in ("source_check", "scope_check", "rights_check", "uncertainties"):
        text(note[field])
    if doc["kind"] == "specimen" and note["outcome"] == "recommend":
        require("staged_sha256" in record, "specimen requires independent source collection")
    return {"note_matches": True, "state": "pending", "outcome": note["outcome"],
            "reviewer_identity_verified": False, "note_sha256": fingerprint(note)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("snapshot")
    sub.add_parser("audit")
    sub.add_parser("impact").add_argument("media_id")
    triage = sub.add_parser("inspect")
    triage.add_argument("proposal", type=Path)
    triage.add_argument("--staged", type=Path)
    triage.add_argument("--review", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "inspect":
            doc = submission(args.proposal)
            if args.review:
                obj = crosscheck(doc, submission(args.review), args.staged)
            else:
                record = inspect(doc, args.staged)
                obj = {"record": record, "submission_sha256": fingerprint(record),
                       "snapshot_sha256": fingerprint(snapshot())}
        elif args.command == "impact":
            obj = impact(args.media_id)
        elif args.command == "audit":
            obj = audit()
        else:
            obj = snapshot()
    except (KeyError, TypeError, OSError, ValueError, RecursionError, AttributeError) as exc:
        parser.error(str(exc))
    print(json.dumps(obj, indent=2, sort_keys=True, ensure_ascii=False))


if __name__ == "__main__":
    main()
