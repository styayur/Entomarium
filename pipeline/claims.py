"""Bind the reviewed bilingual teaching statements to their evidence and atlas terms."""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

SOURCE = Path(__file__).resolve().parents[1] / "data/morphology/claims.json"
LOCATORS = {"order_feature": ("order", "index"), "order_caveat": ("order",),
            "trait": ("bucket", "key"), "comparison": ("group",)}


def _sha256(value):
    data = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


def _require(ok, message):
    if not ok:
        raise ValueError(f"Morphology claims: {message}")


def _value(morphology, claim):
    kind = claim["kind"]
    if kind == "trait":
        return morphology["trait_groups"][claim["bucket"]][claim["key"]]
    if kind == "comparison":
        return morphology["comparison_notes"][claim["group"]]
    order = morphology["order_diag"][claim["order"]]
    if kind == "order_feature":
        return {k: order["features_" + k][claim["index"]] for k in ("zh", "en")}
    _require(kind == "order_caveat", "unknown statement kind")
    return {k: order["caveat_" + k] for k in ("zh", "en")}


def digest_claim(morphology, claim):
    """Fingerprint both languages, plus any basis, label or grade, under the stable ID."""
    return _sha256({"id": claim["id"], "value": _value(morphology, claim)})


def _publication(row, sources):
    published = {k: v for k, v in row.items() if k not in ("source_ids", "revision", "binding_sha256")}
    published["sources"] = [{"id": ref, **{k: sources[ref][k] for k in ("title", "url", "section")}}
                            for ref in row["source_ids"]]
    return published



def _nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def _locations(m):
    for order, d in m["order_diag"].items():
        zh, en = d["features_zh"], d["features_en"]
        _require(isinstance(zh, list) and isinstance(en, list) and len(zh) == len(en) > 0,
                 f"unpaired features for {order}")
        for index in range(len(zh)):
            yield ("order_feature", order, index)
        yield ("order_caveat", order)
    for bucket, group in m["trait_groups"].items():
        for key in group:
            yield ("trait", bucket, key)
    for key in m["comparison_notes"]:
        yield ("comparison", key)


def _validate_sources(sources, atlas):
    urls = set()
    for ref, source in sources.items():
        url = source["url"]
        parsed = urlsplit(url)
        _require(parsed.scheme == "https" and parsed.hostname and not parsed.username and
                 not parsed.password and not any(c.isspace() for c in url) and url not in urls,
                 f"invalid or duplicate URL {ref}")
        urls.add(url)
        _require(re.fullmatch("[a-z][a-z0-9]*", ref) and _nonempty(source["section"])
                 and _nonempty(source["title"]), f"missing source locator {ref}")
        _require(re.fullmatch(r"\d{4}-\d{2}-\d{2}", source["checked"]) and
                 (source["method"] == "browser" or (source["method"] == "http" and
                  re.fullmatch("[a-f0-9]{64}", source["page_sha256"]))), f"source check {ref}")
        if ref in atlas["sources"]:
            shared = atlas["sources"][ref]
            _require(url == shared["url"] and source["title"] == shared["title"],
                     f"atlas source disagrees for {ref}")


def _bind(m, atlas, reviewed):
    _require(reviewed["schema_version"] == 1, "unsupported schema")
    sources = reviewed["sources"]
    _validate_sources(sources, atlas)
    traits = {item["id"]: item for item in atlas["traits"]}
    _require(len(traits) == len(atlas["traits"]), "duplicate atlas trait")
    keys = {item["order"]: item["trait_id"] for item in atlas["key"]}
    _require(set(keys) == set(m["order_diag"]) and len(keys) == len(atlas["key"]),
             "atlas key and order cards differ")
    if "pairs" in m:
        groups = {item["id"] for item in m["pairs"]}
        _require(groups == set(m["comparison_notes"]) and len(groups) == len(m["pairs"]),
                 "comparison groups differ")
    pending = set(_locations(m))
    ids, used, keyed = set(), set(), set()
    result = []
    for row in reviewed["records"]:
        cid, kind = row["id"], row["kind"]
        _require(re.fullmatch(r"claim\.(?:order|trait|comparison)\.[a-z._]+", cid) and cid not in ids,
                 f"duplicate or invalid identifier {cid}")
        ids.add(cid)
        expected = {"id", "kind", "trait_ids", "scope", "confidence", "status", "source_ids",
                    "sha256", "binding_sha256", *LOCATORS[kind]}
        _require(set(row) - {"revision"} == expected, f"unexpected fields in {cid}")
        _require(kind != "order_feature" or type(row["index"]) is int, f"feature index {cid}")
        location = (kind, *(row[k] for k in LOCATORS[kind]))
        _require(location in pending, f"duplicate or unknown location {cid}")
        pending.remove(location)
        _require(row["confidence"] == "teaching" and row["status"] == "source_checked",
                 f"unsupported evidence level {cid}")
        _require(set(row["scope"]) == {"zh-CN", "en"} and all(map(_nonempty, row["scope"].values())),
                 f"scope missing for {cid}")
        for key, registry in (("source_ids", sources), ("trait_ids", traits)):
            refs = row[key]
            _require(isinstance(refs, list) and len(set(refs)) == len(refs) > 0
                     and set(refs) <= registry.keys(), f"unknown, duplicate or missing {key} in {cid}")
        used.update(row["source_ids"])
        for trait in row["trait_ids"]:
            _require(traits[trait]["verification"] == "source-checked" and
                     traits[trait]["confidence"] == "teaching", f"unchecked atlas term {trait}")
        if kind == "order_feature" and keys[row["order"]] in row["trait_ids"]:
            keyed.add(row["order"])
        _require(all(map(_nonempty, _value(m, row).values())) and row["sha256"] == digest_claim(m, row),
                 f"bilingual statement changed for {cid}")
        if "revision" in row:
            rev = row["revision"]
            _require(_nonempty(rev["reason_zh"]) and re.fullmatch("[a-f0-9]{64}", rev["previous_sha256"])
                     and rev["previous_sha256"] != row["sha256"], f"revision provenance {cid}")
        claim = _publication(row, sources)
        _require(_sha256(claim) == row["binding_sha256"], f"evidence mapping changed for {cid}")
        result.append(claim)
    _require(not pending, f"missing statements {sorted(pending)}")
    _require(used == set(sources), "unused citation")
    _require(keyed == set(keys), "order key trait absent from features")
    return result


def bind_claims(morphology, atlas):
    """Return a deterministic projection. Existing public claims grant no evidence status."""
    try:
        return _bind(morphology, atlas, json.loads(SOURCE.read_bytes()))
    except (AttributeError, KeyError, TypeError, IndexError) as exc:
        raise ValueError(f"Invalid morphology evidence shape ({exc})") from exc
