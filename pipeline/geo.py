"""Publish only reviewed continent IDs and calendar months from licensed observations."""
from __future__ import annotations

from datetime import datetime
from hashlib import sha256
import json
import re

from . import config
from .intake import ROOT as INTAKE, index, require, rows
from .licensing.rules import CANONICAL_LICENSE_URLS

ROOT = config.DATA / "ecology"
API = config.INAT_BASE
CATALOGUE = "https://www.inaturalist.org/places/inaturalist-places.csv.zip"
# iNaturalist place_type 29, admin_level -10, verified in the places export and API.
CONTINENTS = {97389: "South America", 97391: "Europe", 97392: "Africa",
              97393: "Oceania", 97394: "North America", 97395: "Asia"}
ALLOWED = {"cc-by", "cc0"} & config.ALLOWED_RELEASE_LICENSES
TAXON_BLOCKS = {"taxon_changed", "taxon_flagged", "taxon_privacy", "protection_unknown",
                "conservation_risk", "conservation_review"}
OBSERVATION_BLOCKS = {"not_mappable", "protected_location", "threatened_or_unknown",
                      "observation_flagged", "source_changed", "license_changed"}
PUBLIC_FIELDS = ("observation", "source", "taxon_id", "license", "checked", "observer",
                 "continent", "month")


def _time(value):
    stamp = datetime.fromisoformat(value)
    require(stamp.tzinfo is not None, "missing verification timezone")
    return stamp


def _receipt(row, url):
    require(set(row) == {"source", "sha256", "checked"} and row["source"] == url
            and re.fullmatch("[a-f0-9]{64}", row["sha256"]), "invalid source receipt")
    return _time(row["checked"])


def _batch_times(kind, records, ids):
    """Reconcile each observation and taxon with the source query that checked it."""
    result = {}
    keys = sorted(ids)
    require(len(records) == (len(keys) + 24) // 25, "incomplete query receipts")
    for start in range(0, len(keys), 25):
        batch = keys[start:start + 25]
        url = f"{API}/{kind}/" + ",".join(map(str, batch))
        stamp = _receipt(records[start // 25], url)
        result.update(dict.fromkeys(batch, stamp))
    return result


def _references(media):
    """One join per source observation, including every released photo exactly once."""
    photos = index(rows(INTAKE / "photos.jsonl"), "photo")
    withdrawn = {r["photo"] for r in json.loads((INTAKE / "quarantine.json").read_bytes())["withdrawn"]}
    current = index(media, "source_photo_id")
    require(set(current) == {str(k) for k in photos.keys() - withdrawn}, "media snapshot drift")
    refs, latest = {}, {}
    for pid, m in current.items():
        photo = photos[int(pid)]
        oid = photo["observation"]
        source = f"https://www.inaturalist.org/observations/{oid}"
        require(m["source"] == "inaturalist" and m["source_record_id"] == str(oid)
                and m["media_id"] == "med:" + pid and m["source_page_url"] == source
                and m["observation_license"] == photo["observation_license"]
                and m["license"]["verified_at"] == photo["checked"], "observation provenance drift")
        resolved = (photo["rank"] == "species" and m["identification_confidence"] == "research_grade"
                    and m["species"] == photo["name"] and m["taxon_id"] == f"inat:{photo['taxon']}"
                    and photo["disagreements"] == 0)
        ref = dict(source=source, taxon_id=m["taxon_id"], license=photo["observation_license"],
                   observer=photo["observer"], resolved=resolved)
        require(refs.setdefault(oid, ref) == ref, "conflicting evidence for the same observation")
        stamp = _time(photo["checked"])
        latest[oid] = max(stamp, latest.get(oid, stamp))
    return refs, latest


def _project(media, data, proof):
    require(set(data) == {"schema_version", "source", "continents", "observations"}
            and data["schema_version"] == proof["schema_version"] == 1
            and data["source"] == proof["source"] == "iNaturalist", "invalid geography source")
    refs, latest = _references(media)
    records = index(data["observations"], "observation")
    # Keep the original batches verifiable when an already withheld observation
    # is retired after the geography snapshot. Never project it or count it.
    active_count = len(refs)
    retired = {r["photo"]: r["screened"] for r in json.loads(
        (INTAKE/"quarantine.json").read_bytes())["withdrawn"] if "screened" in r}
    for photo in rows(INTAKE/"photos.jsonl"):
        oid = retired.get(photo["photo"])
        if oid is None or oid not in records:
            continue
        require(oid == photo["observation"] and oid not in refs and records[oid]["withheld"]
                and records[oid]["withheld"] != ["pending_screening"], "invalid archived screening")
        refs[oid] = dict(source=f"https://www.inaturalist.org/observations/{oid}",
                         taxon_id=f"inat:{photo['taxon']}", license=photo["observation_license"],
                         observer=photo["observer"], resolved=True)
        latest[oid] = _time(photo["checked"])
    require(records.keys() == refs.keys(), "observation coverage mismatch")
    require({str(oid): r["withheld"] for oid, r in records.items() if r["withheld"]} == proof["blocked"],
            "withdrawn or restricted observation status changed")
    # Additional intake batches have no geographical claims until independently screened.
    pending = {int(oid) for oid, reasons in proof["blocked"].items() if reasons == ["pending_screening"]}
    eligible = {oid for oid, ref in refs.items() if ref["license"] in ALLOWED and ref["resolved"]} - pending
    taxa = {int(refs[oid]["taxon_id"][5:]) for oid in eligible}
    screen = proof["screening"]
    require(screen.keys() == {f"inat:{tid}" for tid in taxa}
            and all(set(reasons) <= TAXON_BLOCKS for reasons in screen.values()), "taxon screening mismatch")
    expected = {str(tid): {"id": tid, "name": name, "source": f"{API}/places/{tid}"}
                for tid, name in CONTINENTS.items()}
    require(data["continents"] == expected, "unverified continent metadata")
    start = _receipt(proof["catalogue"], CATALOGUE)
    end = _receipt(proof["continents"], API + "/places/" + ",".join(expected) + "?geom=false")
    checked_taxa = _batch_times("taxa", proof["taxa"], taxa)
    checked_obs = _batch_times("observations", proof["observations"], eligible)
    require(start <= min(checked_taxa.values()) <= max(checked_taxa.values()) <= min(checked_obs.values())
            <= max(checked_obs.values()) <= end == _time(proof["snapshot"]), "out-of-order verification")
    public = []
    for oid, row in records.items():
        ref = refs[oid]
        require(type(oid) is int and set(row) == {*PUBLIC_FIELDS, "withheld"}
                and all(row[k] == ref[k] for k in ("source", "license", "taxon_id")), "unknown field or source")
        stamp = _time(row["checked"])
        require(latest[oid] <= stamp == checked_obs.get(oid, latest[oid]), f"stale observation {oid}")
        reasons = set(row["withheld"])
        if oid in pending:
            require(reasons == {"pending_screening"} and ref["license"] in ALLOWED and ref["resolved"],
                    "invalid deferred geography")
        elif oid not in eligible:
            expected_block = "license_restricted" if ref["license"] not in ALLOWED else "unresolved_identification"
            require(reasons == {expected_block}, f"missing admission block {oid}")
        else:
            blocks = set(screen[row["taxon_id"]])
            require(blocks <= reasons <= blocks | OBSERVATION_BLOCKS, f"invalid screening decision {oid}")
        if reasons:
            require(all(row[k] is None for k in ("continent", "month", "observer")), f"withheld data exposed {oid}")
            continue
        require(row["observer"] == ref["observer"] and re.fullmatch("[a-zA-Z0-9_.-]+", row["observer"]),
                f"missing observation credit {oid}")
        place, month = row["continent"], row["month"]
        require(place is None or (type(place) is int and place in CONTINENTS), f"invalid continent {oid}")
        require(month is None or (type(month) is int and 1 <= month <= 12), f"invalid month {oid}")
        require(place or month, f"empty observation {oid}")
        public.append({k: row[k] for k in PUBLIC_FIELDS})
    licenses = {code: {"name": f"{name} {version}", "url": url}
                for code in sorted(ALLOWED) for name, version, url in [CANONICAL_LICENSE_URLS[code]]}
    return {
        "schema_version": 1, "source": "iNaturalist", "scope": "recorded_observations",
        "continents": expected, "licenses": licenses, "observations": public,
        "evidence": {
            "checked": proof["snapshot"], "api": API + "/observations",
            "places": proof["continents"]["source"],
            "changes": "Only directly recorded continent membership and calendar month retained.",
            "limits": "Sampling is uneven. These records cannot establish native range or peak activity.",
        },
        "counts": {"total": active_count, "published": len(public), "withheld": active_count - len(public),
                   **{k: sum(r[k] is not None for r in public) for k in ("continent", "month")}},
    }


def build_geography(media):
    """Validate the frozen input offline and return a public, observation-level projection."""
    raw = (ROOT / "geography.json").read_bytes()
    proof = json.loads((ROOT / "geography-source.json").read_bytes())
    require(sha256(raw).hexdigest() == proof["geography_sha256"]
            and sha256((INTAKE / "photos.jsonl").read_bytes()).hexdigest() == proof["intake_sha256"],
            "changed geography or observation snapshot")
    data = json.loads(raw)
    public = _project(media, data, proof)
    summary_path = ROOT/'country-summary.json'
    if summary_path.exists():
        require(sha256(summary_path.read_bytes()).hexdigest() ==
                '13c17edf36787be455c653f295cea4bac7c1bc810e2fad6c638cc1c50a5d64c4',
                'country aggregate requires fresh review')
        summary=json.loads(summary_path.read_bytes())
        # The pinned summary covers the original 2,914 rows (including a
        # retired observation). Only fully withheld rows may be appended.
        records = data['observations']
        snapshot = dict(data, observations=records[:2914])
        frozen = (json.dumps(snapshot, ensure_ascii=False, indent=2) + '\n').encode()
        require(summary['catalogue']==proof['catalogue'] and summary['threshold']==2 and
                summary['snapshot']==proof['snapshot'] and summary['geography_sha256']==sha256(frozen).hexdigest()
                and all(r['withheld'] == ['pending_screening'] for r in records[2914:]),
                'country summary snapshot mismatch')
        seen=set()
        people={}
        for r in public['observations']:
            if r['continent']:
                people.setdefault(r['taxon_id'],set()).add(r['observer'])
        for group in summary['groups']:
            key=(group['taxon_id'],group['place'])
            require(set(group)=={'taxon_id','place','name'} and key not in seen
                    and type(key[1]) is int and key[1]>0 and isinstance(group['name'],str)
                    and 0 < len(group['name']) <= 100 and len(people.get(key[0],()))>=2,
                    'invalid country summary')
            seen.add(key)
        public['countryAggregates']=summary['groups']
        public['evidence']['changes']='Only continent and month per record. Separate country counts require two distinct public observers per species and country.'
        public['evidence']['catalogue']=proof['catalogue']['source']
    return public
