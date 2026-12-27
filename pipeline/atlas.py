"""Validate the reviewed teaching atlas against the exact release photographs.

Source checks are editorial, not an assertion of expert taxonomic determination.
Coordinates use the top left of the decoded full image, radius its shorter side.
"""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit


ATLAS = Path(__file__).resolve().parents[1] / "data/morphology/atlas.json"

# Each rule supports ONE adult morphotype, never the whole order by exclusion.
# Adding a new order requires a source-checked rule, not a default branch.
RULES = {
    "Dermaptera": "forceps", "Coleoptera": "elytra", "Diptera": "haltere",
    "Lepidoptera": "scales", "Hemiptera": "beak", "Hymenoptera": "waist",
    "Mantodea": "raptorial", "Orthoptera": "saltatorial", "Odonata": "odonate",
    "Neuroptera": "lacewing", "Phasmatodea": "stick", "Blattodea": "shield",
}


def load_atlas() -> dict:
    return json.loads(ATLAS.read_text(encoding="utf-8"))


def _require(condition, message):
    if not condition:
        raise ValueError(f"atlas: {message}")


def _text(value):
    return isinstance(value, str) and bool(value.strip())


def _localized(row, *fields):
    for name in fields:
        pair = row.get(name)
        _require(isinstance(pair, dict) and all(_text(pair.get(lang)) for lang in ("zh-CN", "en")),
                 f"{row['id']} missing translation for {name}")


def _index(atlas, field):
    rows = atlas.get(field)
    _require(isinstance(rows, list) and rows, f"missing {field}")
    result = {}
    for row in rows:
        _require(isinstance(row, dict) and _text(row.get("id")), f"missing {field} ID")
        key = row["id"]
        _require(re.fullmatch(r"[a-z][a-z0-9_.-]*", key) and key not in result,
                 f"duplicate or malformed ID {key}")
        result[key] = row
    return result


def validate_atlas(atlas: dict, media: list[dict]) -> dict[str, int]:
    """Fail on stale annotations, missing citations, conflicts or incomplete keys."""
    _require(isinstance(atlas, dict) and type(atlas.get("schema_version")) is int
             and atlas["schema_version"] == 1, "unsupported schema")
    sources = atlas.get("sources")
    _require(isinstance(sources, dict) and sources, "missing sources")
    for sid, ref in sources.items():
        _require(_text(sid) and isinstance(ref, dict) and _text(ref.get("title"))
                 and _text(ref.get("url")), f"incomplete citation {sid}")
        parsed = urlsplit(ref["url"])
        _require(parsed.scheme == "https" and parsed.hostname, f"invalid citation URL {sid}")

    traits = _index(atlas, "traits")
    names = set()
    for tid, trait in traits.items():
        _localized(trait, "name", "scope", "definition", "limit", "positive", "negative")
        _require(_text(trait.get("group")) and isinstance(trait.get("aliases"), list)
                 and all(map(_text, trait["aliases"])), f"missing glossary metadata {tid}")
        if tid.startswith(("aism.", "colao.")) or "ontology" in trait:
            from .ontology import SOURCES
            code = tid.upper().replace('.', ':')
            meta = trait.get("ontology", {})
            spec = SOURCES.get(code[0])
            ref = 'obo.' + tid
            _require(spec and code.startswith(spec[0] + ':') and
                     (meta.get("id"), meta.get("version"), meta.get("sha256")) == (code, *spec[1:])
                     and meta.get("license") == "https://creativecommons.org/licenses/by/4.0/"
                     and trait["sources"] == [ref] and trait["aliases"] == [code]
                     and sources.get(ref, {}).get("url") == "https://purl.obolibrary.org/obo/" + code.replace(":", "_"),
                     f"ontology provenance mismatch {tid}")
        for lang in ("zh-CN", "en"):
            label = lang, trait["name"][lang].strip().casefold()
            _require(label not in names, f"duplicate term {label}")
            names.add(label)
            _require(trait["positive"][lang] != trait["negative"][lang], f"conflicting examples {tid}")
        refs = trait.get("sources")
        _require(isinstance(refs, list) and refs and all(_text(s) and s in sources for s in refs),
                 f"missing evidence for {tid}")
        _require(trait.get("grade") in ("supporting", "auxiliary")
                 and trait.get("verification") == "source-checked"
                 and trait.get("confidence") == "teaching", f"unreviewed or overclaimed trait {tid}")
    supporting = {tid for tid, trait in traits.items() if trait["grade"] == "supporting"}
    _require(supporting == set(RULES.values()), "supporting traits must match the reviewed key")

    _require(isinstance(media, list) and all(isinstance(photo, dict) and _text(photo.get("media_id"))
                                             for photo in media), "invalid media list")
    photos = {m["media_id"]: m for m in media}
    _require(len(photos) == len(media), "duplicate media IDs")
    spots = _index(atlas, "hotspots")
    depicted = set()
    annotated = set()
    for sid, spot in spots.items():
        mid, tid = spot.get("media_id"), spot.get("trait_id")
        _require(_text(mid) and mid in photos and _text(tid) and tid in traits,
                 f"orphan hotspot {sid}")
        _require(sid == f"spot.{mid.removeprefix('med:')}.{tid}", f"hotspot ID mismatch {sid}")
        photo = photos[mid]
        digest = photo.get("files", {}).get("full_sha256", "")
        _require(_text(digest) and re.fullmatch(r"[0-9a-f]{64}", digest)
                 and spot.get("full_sha256") == digest and spot.get("order") == photo.get("order")
                 and spot.get("verification") == "visual-checked",
                 f"hotspot needs fresh visual review {sid}")
        _require((digest, tid) not in depicted, f"duplicate image/trait {sid}")
        depicted.add((digest, tid))
        annotated.add(digest)
        for coord in ("x", "y", "r"):
            val = spot.get(coord)
            _require(type(val) in (float, int) and 0 < val < (0.5 if coord == "r" else 1),
                     f"invalid {coord} in {sid}")

    key = _index(atlas, "key")
    orders = set()
    for rid, rule in key.items():
        order, tid = rule.get("order"), rule.get("trait_id")
        _localized(rule, "question", "hint")
        _require(_text(order) and order not in orders and RULES.get(order) == tid and _text(tid)
                 and rid == f"key.{tid}"
                 and tid in traits and traits[tid]["grade"] == "supporting",
                 f"conflicting or unsupported rule {rid}")
        orders.add(order)
    _require(orders == RULES.keys() and orders <= {m["order"] for m in media},
             "missing order or unreachable representative")
    return {"traits": len(traits), "hotspots": len(spots), "annotated_media": len(annotated),
            "key_orders": len(key), "atlas_sources": len(sources)}


if __name__ == "__main__":
    print(validate_atlas(load_atlas(), json.loads(
        (ATLAS.parents[1] / "media/media.json").read_text(encoding="utf-8"))))
