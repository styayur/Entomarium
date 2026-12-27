"""Stage additions for review outside the release tree, or recheck the frozen evidence."""
from __future__ import annotations

import argparse
import datetime as dt
import json
import tempfile
import time
from pathlib import Path

import requests

from . import config, inat
from .intake import (ROOT, ORDERS, credit, index, project_photo, project_taxon,
                     require, rows, SEX, STAGES)
from .licensing.rules import classify_photo_license
from .validation import quality


def timestamp(path: Path):
    return dt.datetime.fromtimestamp(path.stat().st_mtime, dt.timezone.utc).isoformat(timespec="seconds")


def write_rows(path: Path, data):
    with path.open("w", encoding="utf-8", newline="\n") as f:
        for record in data:
            f.write(json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n")


def encode(p, raw, fetched, root, *, exclude_hashes=()):
    """Input is the published large JPEG rendition. Hash exactly these bytes."""
    pid, oid = p["photo"], p["observation"]
    credit(p)
    decision = classify_photo_license(p["license"])
    require(decision.allowed and p["observation_license"] in config.ALLOWED_RELEASE_LICENSES,
            f"restricted license {pid}")
    require(p["rank"] == "species" and p["grade"] == "research" and not p["disagreements"],
            f"unconfirmed species {pid}")
    im = quality.decode(raw)
    require(im and im.format == "JPEG" and quality.dimension_ok(im), f"invalid or small image {pid}")
    perceptual = quality.phash(im)
    require(quality.is_near_duplicate(perceptual, exclude_hashes) is None, 'near_duplicate')
    files = {}
    ext = p.get("file_ext", "jpg")
    log = [f"fetched large.{ext} ({len(raw)}B, {im.width}x{im.height})"]
    for label, folder, side, q in (("full", "full", config.FULL_LONG_SIDE, config.WEBP_FULL_Q),
                                  ("thumb", "thumbs", config.THUMB_LONG_SIDE, config.WEBP_THUMB_Q)):
        path = Path("assets") / folder / f"med_{pid}.webp"
        (root / path).parent.mkdir(exist_ok=True, parents=True)
        b = quality.to_webp_bytes(im, side, q)
        (root / path).write_bytes(b)
        files[label + "_webp"] = path.as_posix()
        files[label + "_sha256"] = quality.sha256_bytes(b)
        log.append(f"webp {label}<={side} q{q} ({len(b)}B)")
    return {"media_id": f"med:{pid}", "source": "inaturalist", "kind": "observation",
            "source_photo_id": str(pid), "source_record_id": str(oid),
            "source_original_url": inat.photo_size_url(pid, "original", ext),
            "source_page_url": f"https://www.inaturalist.org/observations/{oid}",
            "license": decision.to_dict(),
            "attribution": {"creator": credit(p), "required": decision.attribution_required,
                            "credit_text": p["credit"]},
            "taxon_id": f"inat:{p['taxon']}", "species": p["name"], "order": ORDERS[p["order"]],
            "identification_confidence": "research_grade", "fetched_at": fetched,
            "integrity": {"sha256_original": quality.sha256_bytes(raw), "bytes_original": len(raw)},
            "image": {"width": im.width, "height": im.height,
                      "format_original": "jpeg", "format_derived": "webp"},
            "files": files, "phash": perceptual, "processing_log": log,
            "review": {"status": "auto-approved", "approved_for": ["index", "collection"],
                       "reviewer": "pipeline/intake-v1",
                       "notes": "Photo and observation rights, community ID and lineage checked. Collection only."}}


class Session:
    """Polite, bounded, unauthenticated batches. Fail on partial responses or 429."""

    def __init__(self):
        self.http = requests.Session()
        self.http.headers.update({"User-Agent": config.USER_AGENT})

    def get(self, url):
        time.sleep(1.1)
        r = self.http.get(url, timeout=config.REQUEST_TIMEOUT, allow_redirects=False)
        r.raise_for_status()
        require(r.status_code == 200, "redirect or unexpected response")
        return r

    def records(self, kind, ids):
        keys = sorted(set(ids))
        for i in range(0, len(keys), 25):
            batch = keys[i:i + 25]
            url = f"{config.INAT_BASE}/{kind}/" + ",".join(map(str, batch))
            results = self.get(url).json()["results"]
            require(set(index(results, "id")) == set(batch), f"missing or withdrawn {kind} in {batch}")
            for r in results:
                yield r

    def verify_terms(self):
        data = index(self.get(config.INAT_BASE + "/controlled_terms").json()["results"], "id")
        for attr, expected in ((1, STAGES), (9, SEX)):
            current = {x["id"]: x["label"].lower() for x in data[attr]["values"]}
            require(all(current[k] == v for k, v in expected.items()), "controlled vocabulary drift")


def recheck(session, verify_bytes=False):
    history = json.loads((ROOT / "quarantine.json").read_bytes())
    withdrawn = {q["photo"] for q in history["withdrawn"]}
    photos = [p for p in rows(ROOT / "photos.jsonl") if p["photo"] not in withdrawn]
    taxa = index(rows(ROOT / "taxa.jsonl"), "id")
    session.verify_terms()
    for t in session.records("taxa", taxa):
        frozen = taxa[t["id"]]
        require(dict(project_taxon(t), checked=frozen["checked"]) == frozen, f"taxon change {t['id']}")
    requested = {}
    for p in photos:
        requested.setdefault(p["observation"], []).append(p)
    for o in session.records("observations", requested):
        for p in requested[o["id"]]:
            current = project_photo(o, p["photo"])
            require(current == {k: v for k, v in p.items() if k not in ("checked", "sha256_large")},
                    f"source changed {p['photo']}")
            if verify_bytes:
                b = session.get(inat.photo_size_url(p["photo"], "large", p.get("file_ext", "jpg"))).content
                require(quality.sha256_bytes(b) == p["sha256_large"], f"changed bytes {p['photo']}")
    print(f"Rechecked {len(photos)} photo records and {len(taxa)} taxa. Remote bytes: {verify_bytes}")


def stage(session, plan):
    """Plan is JSONL with numeric observation and photo IDs. Never auto-promote."""
    selected = index(rows(plan), "photo")
    require(0 < len(selected) <= 400 and all(
        type(p[k]) is int and p[k] > 0 for p in selected.values() for k in ("observation", "photo")),
        "expected 1–400 positive integer pairs")
    existing = index(rows(ROOT / "photos.jsonl"), "photo")
    require(not existing.keys() & selected.keys(), "duplicate photo ID")
    denied = {q["photo"] for q in json.loads((ROOT / "quarantine.json").read_bytes())["excluded"]}
    require(not denied.intersection(selected), "quarantined photo ID")
    target = config.CACHE / "staged" / dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    target.mkdir(parents=True, exist_ok=False)
    session.verify_terms()
    obs = index(session.records("observations", [p["observation"] for p in selected.values()]), "id")
    checked = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    candidates = [project_photo(obs[p["observation"]], p["photo"]) for p in selected.values()]
    taxa = {t["id"]: dict(project_taxon(t), checked=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
            for t in session.records("taxa", [p["taxon"] for p in candidates])}
    prior = rows(config.DERIVED / "media.jsonl") + rows(ROOT / "additions.jsonl")
    seen = [m["phash"] for m in prior]
    shas = {m["integrity"]["sha256_original"] for m in prior}
    additions = []
    for p in candidates:
        pid = p["photo"]
        t = taxa[p["taxon"]]
        require(t["name"] == p["name"] and t["rank"] == p["rank"] == "species"
                and t["ancestors"]["order"][0] == p["order"] and not p["disagreements"]
                and p["observation_license"] in config.ALLOWED_RELEASE_LICENSES, f"review required {pid}")
        credit(p)
        raw = session.get(inat.photo_size_url(pid, "large", p.get("file_ext", "jpg"))).content
        fetched = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
        sha = quality.sha256_bytes(raw)
        require(sha not in shas, f"duplicate bytes {pid}")
        m = encode(p, raw, fetched, target)
        require(quality.is_near_duplicate(m["phash"], seen) is None, f"near duplicate {pid}")
        p.update(checked=checked, sha256_large=sha)
        additions.append(m)
        shas.add(sha)
        seen.append(m["phash"])
    write_rows(target / "additions.jsonl", additions)
    write_rows(target / "taxa.jsonl", taxa.values())
    write_rows(target / "photos.jsonl", candidates)
    print(f"Staged for review only: {target}")


def check_multiview_bytes(source: Path):
    """Offline replay with local source renditions. Only temporary files are written."""
    records = index(rows(ROOT / "additions.jsonl"), "source_photo_id")
    evidence = index(rows(ROOT / "photos.jsonl"), "photo")
    links = json.loads((ROOT / "multiview-v0.3.json").read_bytes())
    count = 0
    with tempfile.TemporaryDirectory() as work:
        for link in links:
            pid = link["candidate"]
            if pid is None:
                continue
            p, m = evidence[pid], records[str(pid)]
            ext = p.get("file_ext", "jpg")
            require(ext in inat.JPEG_EXTENSIONS and type(pid) is int, "invalid source name")
            raw = (source / f"{pid}.{ext}").read_bytes()
            require(quality.sha256_bytes(raw) == p["sha256_large"], f"changed input {pid}")
            replay = encode(p, raw, m["fetched_at"], Path(work))
            require(replay == m, f"processing drift {pid}")
            for key in ("full_webp", "thumb_webp"):
                rel = replay["files"][key]
                require((Path(work)/rel).read_bytes() == (config.APP_ASSETS.parent/rel).read_bytes(),
                        f"derived image drift {pid}")
            count += 1
    print(f"Verified {count} multiview inputs and {2 * count} derived WebP images.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--stage", type=Path)
    mode.add_argument("--recheck", action="store_true")
    mode.add_argument("--recheck-bytes", action="store_true")
    mode.add_argument("--check-multiview-bytes", type=Path, metavar="JPEG_DIR")
    args = parser.parse_args()
    if args.stage:
        stage(Session(), args.stage)
    elif args.check_multiview_bytes:
        check_multiview_bytes(args.check_multiview_bytes)
    else:
        recheck(Session(), args.recheck_bytes)
