"""Resume bounded, rare-order-first discovery. Never publish from the queue."""
from collections import Counter
from datetime import datetime, timezone
import argparse
import json
from urllib.parse import urlencode

import requests

from . import config, inat, intake
from .biodiversity import align
from .intake_stage import Session, encode
from .validation import quality


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def save(path, item):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(item, ensure_ascii=False), encoding="utf-8")
    temp.replace(path)


def priority(media):
    counts = Counter(m["order"] for m in media)
    return sorted(intake.ORDERS, key=lambda k: (counts[intake.ORDERS[k]], k))


def collect(session, root, limit, page):
    root.mkdir(parents=True, exist_ok=True)
    session.verify_terms()
    prior = intake.rows(intake.ROOT / "photos.jsonl")
    blocked = {x["photo"] for x in json.loads((intake.ROOT/"quarantine.json").read_bytes())["excluded"]}
    media = intake.rows(config.DERIVED/"media.jsonl") + intake.rows(intake.ROOT/"additions.jsonl")
    staged = Counter()
    known = {p["photo"] for p in prior}
    for path in sorted(root.glob("candidate-*.json")):
        entry = json.loads(path.read_bytes())
        if entry.get("query"):
            staged[entry["query"]] += 1
        if entry["photo"]["photo"] in known:
            continue
        prior.append(entry["photo"])
        media.append(entry["media"])
    seen = {p["observation"] for p in prior}
    blocked.update(p["photo"] for p in prior)
    species = {p["taxon"] for p in prior}
    hashes = [m["phash"] for m in media]
    originals = {m["integrity"]["sha256_original"] for m in media}
    for order in priority(media):
        done = root / f"query-{order}-{page}-{limit}.json"
        if done.exists():
            continue
        params = dict(taxon_id=order, photos="true", license="cc0,cc-by", photo_license="cc0,cc-by",
                      quality_grade="research", per_page=100, order_by="votes", page=page)
        url = config.INAT_BASE + "/observations?" + urlencode(params)
        try:
            results = session.get(url).json()["results"]
            count = staged[done.name]
            for obs in results:
                if count >= limit:
                    break
                taxon = obs.get("taxon") or {}
                if (obs["id"] in seen or taxon.get("rank") != "species" or taxon["id"] in species
                        or obs["num_identification_disagreements"] or not obs["photos"]):
                    continue
                pid = obs["photos"][0]["id"]
                if pid in blocked:
                    continue
                try:
                    p = intake.project_photo(obs, pid)
                    intake.require(p["observation_license"] in config.ALLOWED_RELEASE_LICENSES, "rights")
                    t = intake.project_taxon(next(session.records("taxa", [p["taxon"]])))
                    intake.require(not t["unresolved_flags"] and t["name"] == p["name"]
                                   and t["ancestors"]["order"][0] == order == p["order"], "lineage")
                    t["checked"] = now()
                    crosswalk = align(session, t)
                    intake.require(crosswalk["exact"], "crosswalk")
                    fresh = next(session.records("observations", [obs["id"]]))
                    intake.require(intake.project_photo(fresh, pid) == p, "source changed")
                    raw = session.get(inat.photo_size_url(pid, "large", p.get("file_ext", "jpg"))).content
                    m = encode(p, raw, now(), root)
                    digest = m["integrity"]["sha256_original"]
                    intake.require(digest not in originals and quality.is_near_duplicate(m["phash"], hashes) is None,
                                   "duplicate")
                except (ValueError, KeyError) as error:
                    print("hold", pid, str(error)[:100])
                    continue
                p.update(checked=now(), sha256_large=digest)
                save(root/f"candidate-{pid}.json", dict(photo=p, media=m, taxon=t, match=crosswalk,
                                                       query=done.name, decision="needs_visual_review"))
                print("review", pid, p["name"])
                seen.add(obs["id"])
                species.add(t["id"])
                originals.add(digest)
                hashes.append(m["phash"])
                count += 1
            save(done, dict(url=url, checked=now(), results=len(results), staged=count))
        except requests.RequestException as error:
            print("incomplete", order, error)
            if error.response is not None and error.response.status_code == 429:
                raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=1, choices=range(1, 11))
    parser.add_argument("--page", type=int, default=1, choices=range(1, 101))
    args = parser.parse_args()
    collect(Session(), config.CACHE / "expansion", args.limit, args.page)
