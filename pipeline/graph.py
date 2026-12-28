"""Deterministic offline index over the approved, separately licensed collections.

The original datasets retain their detailed claims and qualifiers. A specimen is
a set of photographic views in one observation, never an assertion of individual
identity. Only an admitted geography excerpt receives an observation licence.
"""
from __future__ import annotations

from collections import defaultdict
from hashlib import sha256
import json
import re
from urllib.parse import urlsplit


SCHEMA_VERSION = 1
LICENSES = {
    "cc0": ("CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    "cc-by": ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"),
}
# Each type signature constrains both endpoints. Navigation may traverse either way.
SIGNATURES = {
    "parent": ("Taxon", "Taxon"),
    "classified_as": ("Specimen", "Taxon"),
    "observed_in": ("Specimen", "Observation"),
    "depicts": ("Media", "Specimen"),
    "licensed_under": ("Media Observation Evidence", "License"),
    "annotated_by": ("Media", "Evidence"),
    "shows": ("Evidence", "Morphology"),
    "cites": ("Taxon DiagnosticRule Morphology ConfusionGroup LearningItem Ecology Evidence", "Evidence"),
    "candidate": ("DiagnosticRule", "Taxon"),
    "scope": ("DiagnosticRule", "Taxon"),
    "uses_trait": ("DiagnosticRule LearningItem Ecology ConfusionGroup Evidence", "Morphology"),
    "example": ("DiagnosticRule ConfusionGroup", "Media"),
    "about": ("Ecology LearningItem Evidence", "Taxon"),
    "counterpart": ("Ecology", "Taxon"),
    "habitat": ("Ecology", "Habitat"),
    "uses_media": ("LearningItem", "Media"),
    "compares": ("LearningItem", "ConfusionGroup"),
    "uses_rule": ("LearningItem", "DiagnosticRule"),
    "uses_account": ("LearningItem", "Ecology"),
    "illustration": ("Ecology", "Media"),
    "describes": ("Ecology", "Ecology"),
}
KINDS = set().union(*(words.split() for pair in SIGNATURES.values() for words in pair))
FIELDS = {"id", "kind", "label", "source", "confidence", "digest"}
SOURCES = {"taxonomy", "taxa", "media", "atlas", "morphology", "practice",
           "quizzes", "geography", "ecology"}


def _require(condition, detail):
    if not condition:
        raise ValueError("graph: " + detail)


def _digest(row):
    payload = json.dumps(row, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":"))
    return sha256(payload.encode("utf-8")).hexdigest()


def _index(rows, field="id"):
    table = {}
    for row in rows:
        key = row[field]
        _require(key not in table, f"duplicate {field} {key}")
        table[key] = row
    return table


def _url(value):
    parsed = urlsplit(value)
    return (parsed.scheme == "https" and parsed.hostname and not parsed.username
            and not parsed.password and not re.search(r"[\s\\]", value))


def _text(value):
    return isinstance(value, str) and bool(value.strip()) and not re.search(r"[\x00-\x1f]", value)


def _triplet(row):
    return row["source"], row["relation"], row["target"]


def _edge(key):
    return dict(zip(("source", "relation", "target"), key))


class _Graph:
    def __init__(self):
        self.nodes = {}
        self.edges = set()

    def add(self, key, kind, label, source, confidence, record, *, zh=None, url=None):
        _require(key not in self.nodes, f"duplicate node {key}")
        node = dict(id=key, kind=kind, label=label, source=source + ".json",
                    confidence=confidence, digest=_digest(record))
        if zh:
            node["zh"] = zh
        if url is not None:
            node["url"] = url
        self.nodes[key] = node

    def link(self, source, relation, target):
        self.edges.add((source, relation, target))

    def reference(self, source, key, record, grade):
        self.add(key, "Evidence", record["title"], source, grade, record, url=record["url"])

    def export(self, version):
        graph = dict(schema_version=SCHEMA_VERSION, version=version,
                     nodes=[self.nodes[key] for key in sorted(self.nodes)],
                     edges=[_edge(key) for key in sorted(self.edges)])
        validate_graph(graph)
        return graph


def _taxonomy(g, tree, taxa):
    authority = tree["source"]
    _require(authority["license"] == LICENSES["cc-by"][1] and authority["doi"].startswith("10."),
             "missing taxonomic authority rights")
    ref = "evidence:col:" + _digest(authority["doi"])[:24]
    g.add(ref, "Evidence", "Catalogue of Life " + authority["release"], "taxonomy",
          "name_and_lineage", authority, url="https://doi.org/" + authority["doi"])
    g.link(ref, "licensed_under", "license:cc-by")
    names = {}
    primary = _index(taxa, "taxon_id")
    nodes = _index(tree["nodes"])
    _require(primary.keys() <= nodes.keys(), "taxon missing from hierarchy")
    for tid, t in nodes.items():
        base = primary.get(tid)
        if base:
            _require((base["rank"], base["scientific_name"]) == (t["rank"], t["name"]),
                     f"mismatched taxon {tid}")
            zh = base.get("common_names", {}).get("zh-CN", {})
            if t["rank"] == "order" and zh.get("source", "").startswith("https://"):
                key = "evidence:order:" + tid
                g.add(key, "Evidence", t["name"], "taxa", zh["verification"], zh,
                      url=zh["source"], zh=zh["value"])
                g.link(tid, "cites", key)
            for record in base.get("name_evidence", []):
                key = "evidence:name:" + tid + ":" + _digest([record["zh"], record["url"]])[:24]
                g.add(key, "Evidence", record["source"], "taxa", record["grade"], record,
                      url=record["url"], zh=record["zh"])
                g.link(tid, "cites", key)
        g.add(tid, "Taxon", t["name"], "taxonomy", t["status"], [t, base],
              zh=t.get("zh"), url=t["reference"])
        if t["rank"] in {"class", "order", "family"}:
            pair = t["rank"], t["name"]
            _require(pair not in names, f"ambiguous taxon {pair}")
            names[pair] = tid
        if t["parent"] is not None:
            g.link(tid, "parent", t["parent"])
        if t["status"] == "aligned":
            _require(t["rank"] == "species" and t.get("authority") and t.get("accepted"),
                     f"missing name match {tid}")
            g.link(tid, "cites", ref)
        else:
            _require(not t.get("accepted") and not t.get("synonyms"), f"uncertain synonym {tid}")
    return nodes, names


def _collection(g, media, taxa, geography):
    views = defaultdict(list)
    sources = {}
    for mid, m in media.items():
        oid, tid = m["source_record_id"], m["taxon_id"]
        page = "https://www.inaturalist.org/observations/" + oid
        _require(mid == "med:" + m["source_photo_id"] and oid.isdigit()
                 and m["source_page_url"] == page and m["source"] == "inaturalist",
                 f"invalid media source {mid}")
        lic = m["license"]
        code = lic["code"]
        _require(code in LICENSES and LICENSES[code] == (lic["name"]+" "+lic["version"], lic["url"])
                 and lic["redistributable"] and lic["commercial_use"] and lic["verified_at"]
                 and m["attribution"]["credit_text"].strip() and m["attribution"]["creator"].strip()
                 and m["review"]["status"] in {"auto-approved", "approved"},
                 f"unverified rights or review {mid}")
        rank = taxa[tid]["rank"]
        _require({"research_grade": "species", "order_only": "order", "species_unconfirmed": "complex"}
                 .get(m["identification_confidence"]) == rank
                 and m["species"] == (taxa[tid]["name"] if rank == "species" else ""),
                 f"unsupported identification {mid}")
        source = tid, page, m["observation_license"], m["identification_confidence"]
        _require(sources.setdefault(oid, source) == source, f"mixed observation {oid}")
        views[oid].append(mid)
        g.add(mid, "Media", "iNaturalist #" + m["source_photo_id"], "media", "photo_checked",
              m, url=page)
        g.link(mid, "depicts", "specimen:" + oid)
        g.link(mid, "licensed_under", "license:" + code)
    geo = _index(geography["observations"], "observation")
    _require(geo.keys() <= {int(key) for key in sources}, "orphan geographic record")
    for oid, (tid, page, code, confidence) in sources.items():
        sid, obs = "specimen:" + oid, "obs:" + oid
        g.add(sid, "Specimen", taxa[tid]["name"] + " · " + oid, "media", confidence,
              [tid, sorted(views[oid])])
        g.link(sid, "observed_in", obs)
        g.link(sid, "classified_as", tid)
        row = geo.get(int(oid))
        if row is not None:
            _require(code in LICENSES and row["license"] == code and row["source"] == page
                     and row["taxon_id"] == tid and row["observer"].strip()
                     and geography["licenses"][code]["url"] == LICENSES[code][1]
                     and (row["continent"] is None or str(row["continent"]) in geography["continents"])
                     and (row["month"] is None or row["month"] in range(1, 13)),
                     f"geography differs from observation {oid}")
            g.link(obs, "licensed_under", "license:" + code)
        g.add(obs, "Observation", "iNaturalist #" + oid, "geography" if row else "media",
              "recorded" if row else "source_only", row or [oid, page], url=page)


def _atlas(g, atlas, morphology, families, names, media):
    for code, source in atlas["sources"].items():
        ref = "evidence:atlas:" + code
        g.reference("atlas", ref, source, "source_checked")
        if code.startswith("obo."):
            # The ontology scope describes the reference, never a scored taxon.
            scope = ("class", "Insecta") if code.startswith("obo.aism.") else ("order", "Coleoptera")
            g.link(ref, "about", names[scope])
            g.link(ref, "licensed_under", "license:cc-by")
        # Index a bibliography entry by an explicitly named rank and taxon.
        # This does not assert the trait occurs in every member of that group.
        heading = re.fullmatch(r".+ · (Family|Order) ([A-Z][a-z]+)", source["title"])
        if heading:
            rank, name = heading.groups()
            if (rank.lower(), name) in names:
                g.link(ref, "about", names[rank.lower(), name])
    traits = _index(atlas["traits"])
    for key, t in traits.items():
        _require(t["verification"] == "source-checked" and t["sources"] and t["limit"],
                 f"unchecked term {key}")
        g.add("trait:" + key, "Morphology", t["name"]["en"], "atlas", t["grade"], t,
              zh=t["name"]["zh-CN"])
        for code in t["sources"]:
            g.link("trait:" + key, "cites", "evidence:atlas:" + code)
    spots = _index(atlas["hotspots"])
    for key, s in spots.items():
        mid = s["media_id"]
        t = traits[s["trait_id"]]
        _require(s["verification"] == "visual-checked" and s["order"] == media[mid]["order"]
                 and s["full_sha256"] == media[mid]["files"]["full_sha256"], f"unbound mark {key}")
        g.add(key, "Evidence", t["name"]["en"], "atlas", "visual_checked", s, zh=t["name"]["zh-CN"])
        g.link(mid, "annotated_by", key)
        g.link(key, "shows", "trait:" + t["id"])
    rules = _index(atlas["key"], "order")
    for order, rule in rules.items():
        key = rule["id"]
        g.add(key, "DiagnosticRule", rule["question"]["en"], "atlas", "adult_order", rule,
              zh=rule["question"]["zh-CN"])
        g.link(key, "candidate", names["order", order])
        g.link(key, "uses_trait", "trait:" + rule["trait_id"])
        for code in traits[rule["trait_id"]]["sources"]:
            g.link(key, "cites", "evidence:atlas:" + code)
        # Preserve the older diagnostic notes and their actual textbook provenance.
        diag = morphology["order_diag"][order]
        leaf = "evidence:diagnosis:" + order
        g.add(leaf, "Evidence", order, "morphology", "textbook",
              [diag, morphology["reference_works"]], zh=diag["zh"])
        g.link(leaf, "about", names["order", order])
    for rule in families:
        key = rule["id"]
        _require(rule["confidence"] == "moderate" and rule["order"] in rules and rule["limit"],
                 f"unbounded family key {key}")
        g.add(key, "DiagnosticRule", rule["left"]["family"] + " / " + rule["right"]["family"],
              "taxonomy", rule["confidence"], rule)
        g.link(key, "scope", names["order", rule["order"]])
        for side in ("left", "right"):
            arm = rule[side]
            m = media[arm["media_id"]]
            _require(m["family"] == arm["family"] and m["order"] == rule["order"]
                     and m["adult_key"] and m["files"]["full_sha256"] == arm["image_sha256"],
                     f"invalid family illustration {key}")
            g.link(key, "candidate", names["family", arm["family"]])
            g.link(key, "example", arm["media_id"])
        for source in rule["sources"]:
            ref = "evidence:" + key + ":" + _digest(source["url"])[:24]
            g.reference("taxonomy", ref, source, "published")
            g.link(key, "cites", ref)
    return spots, rules


def _comparisons(g, morphology, practice, media):
    pairs = _index(practice["pairs"], "group")
    groups = _index(morphology["pairs"])
    _require(groups.keys() == pairs.keys(), "missing paired comparison")
    for code, record in groups.items():
        key = "group:" + code
        pair = pairs[code]
        notes = morphology["comparison_notes"][code]
        g.add(key, "ConfusionGroup", record["en"], "morphology", "teaching",
              [record, notes, pair], zh=record["zh"])
        ref = "evidence:pair:" + code
        g.add(ref, "Evidence", record["en"], "practice", "visual_checked", pair, zh=record["zh"])
        g.link(key, "cites", ref)
        for side in ("left", "right"):
            state = pair[side]
            mid = state["media_id"]
            m = media[mid]
            _require(m.get("pair") == code and m.get("pair_side") == side and m["adult_key"]
                     and m["files"]["full_sha256"] == state["image_sha256"]
                     and m["order"] == record[side]["order"], f"mismatched group {key}")
            g.link(key, "example", mid)
            g.link(key, "uses_trait", "trait:" + state["trait_id"])
    return pairs


def _claims(g, morphology, names):
    """Bind reviewed teaching statements without upgrading their diagnostic force."""
    if "claims" not in morphology:
        return  # Graphless v0.5 archives have no per-statement audit.
    claims = _index(morphology["claims"])
    _require(claims, "empty morphology claim audit")
    publications = {}
    for key, c in claims.items():
        _require(key.startswith("claim.") and c["status"] == "source_checked"
                 and c["confidence"] == "teaching" and c["sources"]
                 and all(c["scope"][lang].strip() for lang in ("zh-CN", "en")),
                 f"unreviewed teaching statement {key}")
        kind = c["kind"]
        if kind in ("order_feature", "order_caveat"):
            order = c["order"]
            diag = morphology["order_diag"][order]
            g.link(key, "about", names["order", order])
            # Each order card used in legacy answer explanations must lead to
            # the evidence for its individual statements and caveat.
            g.link("evidence:diagnosis:" + order, "cites", key)
            if kind == "order_feature":
                i = c["index"]
                _require(type(i) is int and i >= 0, f"invalid feature index {key}")
                value = {lang: diag["features_" + lang][i] for lang in ("zh", "en")}
            else:
                value = {lang: diag["caveat_" + lang] for lang in ("zh", "en")}
        elif kind == "trait":
            value = morphology["trait_groups"][c["bucket"]][c["key"]]
        elif kind == "comparison":
            value = morphology["comparison_notes"][c["group"]]
            g.link("group:" + c["group"], "cites", key)
        else:
            raise ValueError(f"graph: unknown teaching statement {kind}")
        _require(c["sha256"] == _digest({"id": key, "value": value}),
                 f"changed teaching statement {key}")
        g.add(key, "Evidence", value["en"], "morphology", "teaching", [c, value], zh=value["zh"])
        for trait in c["trait_ids"]:
            g.link(key, "uses_trait", "trait:" + trait)
        for source in c["sources"]:
            code, url, title = source["id"], source["url"], source["title"]
            _require(code and source["section"].strip(), f"missing passage for {key}")
            ref = "evidence:publication:" + code
            if ref not in publications:
                g.add(ref, "Evidence", title, "morphology", "published", [code, title, url], url=url)
                publications[ref] = title, url
            _require(publications[ref] == (title, url), f"conflicting source {code}")
            g.link(key, "cites", ref)


def _answer(key, choices, answer):
    _require(len(choices) >= 2 and len(set(choices)) == len(choices) and choices.count(answer) == 1,
             f"ambiguous answer {key}")


def _learning(g, data, media, names, spots, rules, pairs):
    partitions = {}

    def connect(key, ids, split):
        _require(split in ("train", "test"), f"unknown partition {key}")
        for mid in ids:
            photo = media[mid]
            oid = photo["source_record_id"]
            _require(photo["adult_key"] and "quiz" in photo["review"]["approved_for"]
                     and partitions.setdefault(oid, split) == split,
                     f"adult gate or split leak {key}")
            g.link(key, "uses_media", mid)

    for q in data["quizzes"]:
        key = q["quiz_id"]
        g.add(key, "LearningItem", q["prompt"]["en"], "quizzes", q["evidence"]["tier"],
              q, zh=q["prompt"]["zh-CN"])
        _answer(key, [a["option_id"] for a in q["options"]], q["answer"])
        connect(key, q["media_ids"], q["split"])
        if q.get("confusable_group"):
            g.link(key, "compares", "group:" + q["confusable_group"])
        if q["mode"] == "morphology":
            order = key.removeprefix("q:morph:")
            g.link(key, "about", names["order", order])
        else:
            rank = q["evidence"]["answer_rank"]
            _require(rank in ("order", "family") and len(q["media_ids"]) == 1
                     and media[q["media_ids"][0]][rank] == q["answer"], f"invalid quiz rank {key}")
            order = media[q["media_ids"][0]]["order"]
            g.link(key, "about", names[rank, q["answer"]])
        g.link(key, "cites", "evidence:diagnosis:" + order)
    for q in data["practice"]["items"]:
        key, ids = q["id"], q["mediaIds"]
        _answer(key, q["options"], q["answer"])
        _require(ids and [media[mid]["source_record_id"] for mid in ids] == q["observationIds"]
                 and media[ids[0]]["order"] == q["order"], f"practice source mismatch {key}")
        g.add(key, "LearningItem", q["mode"], "practice", "teaching", q)
        connect(key, ids, q["split"])
        g.link(key, "uses_trait", "trait:" + q["trait"])
        g.link(key, "about", names["order", q["order"]])
        if q.get("group"):
            pair = pairs[q["group"]]
            _require(set(ids) == {pair[side]["media_id"] for side in ("left", "right")}
                     and q["mode"] == "differential" and q["answer"] == ids[0],
                     f"practice pair mismatch {key}")
            g.link(key, "compares", "group:" + q["group"])
            g.link(key, "cites", "evidence:pair:" + q["group"])
        else:
            mark = spots[q["spot"]]
            _require(ids == [mark["media_id"]] and q["trait"] == mark["trait_id"],
                     f"wrong practice mark {key}")
            _require(q["mode"] in {"recognition", "blind", "reasoning", "discovery"}
                     and q["answer"] == (q["order"] if q["mode"] in {"recognition", "blind"}
                                         else q["trait"]), f"inconsistent practice solution {key}")
            g.link(key, "cites", q["spot"])
            if q["mode"] in ("blind", "reasoning"):
                rule = rules[q["order"]]
                _require(rule["trait_id"] == q["trait"], f"practice rule mismatch {key}")
                g.link(key, "uses_rule", rule["id"])


def _ecology(g, data, taxa, media, spots):
    supplement = data["supplement"]
    _require(supplement["status"] == "cross_checked" and supplement["schema_version"] == 1,
             "unreviewed ecological supplement")
    submitted = _index(data["facts"] + data["relationships"]
                       + supplement["records"] + supplement["exercises"])
    _require(submitted.keys() == data["evidence"].keys(), "ecological evidence coverage")
    for code, proof in data["evidence"].items():
        _require(proof["status"] == "cross_checked" and proof["confidence"] == "source_report"
                 and proof["digest"] == _digest(submitted[code]) and proof["anchor"],
                 f"unchecked or stale ecology {code}")
        anchor = proof["anchor"]
        label = " / ".join(anchor) if isinstance(anchor, list) else anchor
        g.add("evidence:account:" + code, "Evidence", label, "ecology", proof["status"], proof)
    for prefix, rows in [("eco:", data["sources"]), ("field:", supplement["sources"])]:
        for code, source in rows.items():
            _require(source["checked_at"] and source["section"], f"unverified reference {code}")
            g.reference("ecology", "evidence:" + prefix + code, source, "published")
    for code, label in data["habitats"].items():
        g.add("habitat:" + code, "Habitat", label["en"], "ecology", "index", label, zh=label["zh-CN"])

    def subject(key, row, relation="about"):
        tid = row["taxon_id"]
        t = taxa[tid]
        _require(t["name"] == row["scientific_name"] and t["rank"] == "species"
                 and t["status"] == "aligned", f"unresolved ecology {key}")
        g.link(key, relation, tid)

    def connect(key, row, table):
        _require(row["sources"], f"no ecology evidence {key}")
        g.link(key, "cites", "evidence:account:" + row["id"])
        for code in row["sources"]:
            g.link(key, "cites", "evidence:" + table + ":" + code)
        for trait in row.get("trait_ids", []):
            g.link(key, "uses_trait", "trait:" + trait)
        for sid in row.get("hotspot_ids", []):
            mark = spots[sid]
            mid = mark["media_id"]
            _require(mark["trait_id"] in row["trait_ids"] and
                     (row.get("media_id") == mid or row.get("taxon_id") == media[mid]["taxon_id"]),
                     f"unrelated ecology mark {key}")
            g.link(key, "cites", sid)

    def account(key, row, table):
        _require(row["limit"] and row["region"], f"no ecology scope {key}")
        g.add(key, "Ecology", row["summary"]["en"], "ecology", "source_report", row,
              zh=row["summary"]["zh-CN"])
        connect(key, row, table)
        if "from" in row:
            subject(key, row["from"])
            subject(key, row["to"], "counterpart")
            _require(row["from"]["taxon_id"] != row["to"]["taxon_id"]
                     and row.get("taxon_id", row["from"]["taxon_id"]) == row["from"]["taxon_id"],
                     f"ambiguous interaction {key}")
        else:
            subject(key, row)

    for row in data["facts"]:
        key = row["id"]
        account(key, row, "eco")
        mid = row["media_id"]
        _require(media[mid]["taxon_id"] == row["taxon_id"] and row["rank"] == "species",
                 f"wrong ecology illustration {key}")
        g.link(key, "illustration", mid)
        for habitat in row["habitats"]:
            _require(row["topic"] == "habitat", f"habitat on unrelated claim {key}")
            g.link(key, "habitat", "habitat:" + habitat)
    interactions = _index(data["relationships"])
    for code, row in interactions.items():
        account("relation:" + code, row, "eco")
    for row in supplement["records"]:
        key = "field:" + row["id"]
        account(key, row, "field")
        if row.get("relationship_id"):
            code = row["relationship_id"]
            effect = interactions[code]
            _require(effect["type"] == row["interaction"]
                     and all(effect[k]["taxon_id"] == row[k]["taxon_id"] for k in ("from", "to")),
                     f"mismatched relationship {key}")
            g.link(key, "describes", "relation:" + code)
    for q in supplement["exercises"]:
        key = "fieldquiz:" + q["id"]
        _answer(key, [x["id"] for x in q["options"]], q["answer_id"])
        _require(q["record_ids"], f"unlinked ecology exercise {key}")
        g.add(key, "LearningItem", q["prompt"]["en"], "ecology", "teaching", q,
              zh=q["prompt"]["zh-CN"])
        connect(key, q, "field")
        for record in q["record_ids"]:
            g.link(key, "uses_account", "field:" + record)
        if q.get("media_id"):
            g.link(key, "uses_media", q["media_id"])


def _phylogeny(g, model, names, atlas):
    """Check each alternative separately. Taxon.parent must remain purely classificatory."""
    _require(model["schema_version"] == 1 and model["root"] == "Dicondylia", "phylogeny root")
    clades = _index(model["nodes"])
    tips = {name for rank,name in names if rank == "order"}
    traits = _index(atlas["traits"])
    schemes = _index(model["hypotheses"])
    _require(set(schemes)=={"Palaeoptera","Metapterygota","Chiastomyaria"}
             and not set(clades) & tips, "ambiguous phylogeny")
    members = {}
    for scheme, profile in schemes.items():
        seen = set()

        def walk(key):
            _require(key not in seen, "cycle or duplicate evolutionary branch")
            seen.add(key)
            if key in tips:
                return {key}
            _require(key in clades, "unrecognized branch")
            children = profile["children"] if key=="Pterygota" else clades[key]["children"]
            _require(len(children)>=2, "empty or unary clade")
            result = set().union(*(walk(child) for child in children))
            _require(members.setdefault(key,result)==result, "shifting clade definition")
            return result

        _require(walk(model["root"])==tips and scheme in seen and len(set(schemes)&seen)==1
                 and profile["sources"] and set(profile["sources"]) <= model["sources"].keys(),
                 "missing tips or hypothesis evidence")
    _require(set(members)==set(clades) and schemes["Palaeoptera"]["children"]==clades["Pterygota"]["children"],
             "unreachable clade or inconsistent default")
    for code, ref in model["sources"].items():
        _require(_text(ref["section"]) and _url(ref["url"]), "unlocated phylogeny source")
        g.reference("taxonomy","evidence:paper:"+code,ref,"published")
    for category, rows in (("clade",clades),("comparison",_index(model["comparisons"]))):
        for key, r in rows.items():
            ident = "evidence:"+category+":"+key
            if category=="clade":
                subjects = members[key]
                title,zh = key,r["zh"]
                _require(r["grade"] in ("synthesis","favoured","alternative","partial"), "unknown topology grade")
            else:
                subjects = set(r["orders"])
                _require(len(subjects)==2 and subjects<=tips and r["traits"] and set(r["traits"])<=traits.keys()
                         and r["answer"] in (0,1) and len(r["options"])==2 and
                         all(len({_text_value[lang] for _text_value in r["options"]})==2 for lang in ("zh-CN","en")),
                         "invalid comparative evidence")
                title,zh = r["title"]["en"],r["title"]["zh-CN"]
                for trait in r["traits"]:
                    g.link(ident,"uses_trait","trait:"+trait)
            _require(r["sources"] and all(_text(r["summary"][lang]) for lang in ("zh-CN","en")),
                     "unsupported evolutionary claim")
            g.add(ident,"Evidence",title,"taxonomy","teaching",r,zh=zh)
            for code in r["sources"]:
                _require(code in model["sources"], "missing evolutionary source")
                g.link(ident,"cites","evidence:paper:"+code)
            for order in subjects:
                g.link(ident,"about",names["order",order])


def build_graph(data: dict, version: str) -> dict:
    """Build a deterministic projection from approved public JSON, keyed by stem."""
    try:
        _require((SOURCES | {"orders"}) <= data.keys(), "incomplete dataset")
        for name in ("atlas", "taxonomy", "practice", "ecology", "geography"):
            _require(type(data[name]["schema_version"]) is int and data[name]["schema_version"] == 1,
                     f"unknown {name} schema")
        g = _Graph()
        for code, (label, url) in LICENSES.items():
            g.add("license:" + code, "License", label, "media", "license_terms", [label, url], url=url)
        tree, atlas = data["taxonomy"], data["atlas"]
        taxa, names = _taxonomy(g, tree, data["taxa"])
        orders = _index(data["orders"], "name")
        _require({(t["name"], t["zh"]) for t in taxa.values() if t["rank"] == "order"}
                 == {(k, r["zh"]) for k, r in orders.items()}, "order catalogue drift")
        media = _index(data["media"], "media_id")
        _collection(g, media, taxa, data["geography"])
        spots, rules = _atlas(g, atlas, data["morphology"], tree["families"], names, media)
        pairs = _comparisons(g, data["morphology"], data["practice"], media)
        _claims(g, data["morphology"], names)
        _learning(g, data, media, names, spots, rules, pairs)
        _ecology(g, data["ecology"], taxa, media, spots)
        if "phylogeny" in tree:
            _phylogeny(g, tree["phylogeny"], names, atlas)
        return g.export(version)
    except (KeyError, IndexError, TypeError, AttributeError) as exc:
        raise ValueError(f"graph: broken or malformed source {exc}") from exc


# Native resource IDs are retained. Qualify only names scoped to a source section.
TYPES = {
    "Taxon": ("inat:", "source aligned review conflicting"),
    "Media": ("med:", "photo_checked"),
    "Specimen": ("specimen:", "research_grade species_unconfirmed order_only"),
    "Observation": ("obs:", "source_only recorded"),
    "License": ("license:", "license_terms"),
    "Morphology": ("trait:", "auxiliary supporting"),
    "DiagnosticRule": ("key. family:", "moderate adult_order"),
    "Evidence": ("spot. evidence: claim.", "source_checked published visual_checked textbook teaching "
                                   "name_and_lineage authority regional literature cross_checked"),
    "ConfusionGroup": ("group:", "teaching"),
    "Habitat": ("habitat:", "index"),
    "Ecology": ("eco: relation: field:", "source_report"),
    "LearningItem": ("learn: q: fieldquiz:", "research_grade curated-teaching teaching"),
}


def _check_links(nodes, outgoing, incoming):
    for key, node in nodes.items():
        kind = node["kind"]
        edges = outgoing[key]
        _require(edges or incoming[key], f"disconnected node {key}")
        if kind == "Taxon":
            path = set()
            cursor = key
            while cursor != "inat:47158":
                parents = outgoing[cursor]["parent"]
                _require(cursor not in path and len(parents) == 1, f"cycle or missing parent {cursor}")
                path.add(cursor)
                cursor = next(iter(parents))
            _require(not outgoing[cursor]["parent"], "invalid taxonomy root")
            if node["confidence"] == "aligned":
                _require(any(nodes[k]["confidence"] == "name_and_lineage" for k in edges["cites"]),
                         f"missing taxonomic authority {key}")
        elif kind == "Specimen":
            _require(edges["observed_in"] == {"obs:" + key.split(":")[1]}
                     and len(edges["classified_as"]) == 1 and incoming[key]["depicts"],
                     f"unlinked specimen {key}")
        elif kind == "Media":
            _require(len(edges["depicts"]) == len(edges["licensed_under"]) == 1,
                     f"missing media link or licence {key}")
            specimen = next(iter(edges["depicts"]))
            obs = "obs:" + specimen.split(":")[1]
            _require(obs in nodes and nodes[obs]["url"] == node["url"], f"wrong observation {key}")
        elif kind == "Observation":
            _require(len(incoming[key]["observed_in"]) == 1 and
                     len(edges["licensed_under"]) == (node["confidence"] == "recorded") and
                     node["url"] == "https://www.inaturalist.org/observations/" + key.split(":")[1],
                     f"invalid observation rights or source {key}")
        elif kind == "License":
            _require(LICENSES.get(key.removeprefix("license:")) == (node["label"], node["url"]),
                     f"wrong licence {key}")
        elif kind == "Evidence":
            if key.startswith("spot."):
                _require(len(edges["shows"]) == len(incoming[key]["annotated_by"]) == 1,
                         f"orphan hotspot {key}")
            elif key.startswith(("evidence:clade:", "evidence:comparison:")):
                _require(edges["about"] and edges["cites"] and all(c.startswith("evidence:paper:") for c in edges["cites"]),
                         "unlinked evolutionary evidence")
            elif key.startswith("claim."):
                _require(node["confidence"] == "teaching" and edges["cites"]
                         and all(nodes[c]["confidence"] == "published" for c in edges["cites"]),
                         f"missing teaching source {key}")
            elif node["confidence"] == "name_and_lineage":
                _require(edges["licensed_under"] == {"license:cc-by"}, "missing authority licence")
        else:
            if kind != "Habitat":
                _require(edges["cites"], f"missing evidence {key}")
            if kind == "Ecology" or key.startswith("fieldquiz:"):
                code = key if key.startswith("eco:") else key.split(":", 1)[1]
                _require("evidence:account:" + code in edges["cites"]
                         and any(nodes[e]["confidence"] == "published" for e in edges["cites"]),
                         f"missing account review or publication {key}")
            if kind == "DiagnosticRule":
                if key.startswith("family:"):
                    _require(len(edges["candidate"]) == len(edges["example"]) == 2
                             and len(edges["scope"]) == 1 and len(edges["cites"]) >= 2
                             and all(outgoing[t]["parent"] == edges["scope"] for t in edges["candidate"]),
                             f"unbounded family rule {key}")
                else:
                    _require(len(edges["candidate"]) == len(edges["uses_trait"]) == 1,
                             f"invalid order rule {key}")
            elif kind == "ConfusionGroup":
                _require(len(edges["example"]) == 2 and edges["uses_trait"], f"incomplete pair {key}")
            elif kind == "Ecology":
                _require(len(edges["about"]) == 1 and len(edges["counterpart"]) <= 1
                         and not edges["about"].intersection(edges["counterpart"])
                         and all(nodes[t]["confidence"] == "aligned"
                                 for t in edges["about"] | edges["counterpart"]),
                         f"unsupported ecological assignment {key}")
                for target in edges["describes"]:
                    _require(target.startswith("relation:") and key.startswith("field:")
                             and edges["about"] == outgoing[target]["about"]
                             and edges["counterpart"] == outgoing[target]["counterpart"],
                             f"incorrect relationship assignment {key}")
                for mid in edges["illustration"]:
                    subjects = outgoing[mid]["depicts"]
                    _require(subjects and all(outgoing[s]["classified_as"] == edges["about"]
                                              for s in subjects), f"wrong illustrated subject {key}")
            elif kind == "LearningItem":
                if key.startswith("fieldquiz:"):
                    _require(edges["uses_account"], f"missing ecological account {key}")
                elif key.startswith("q:morph:"):
                    _require(edges["about"], f"missing quiz subject {key}")
                else:
                    _require(edges["uses_media"], f"missing learning photo {key}")
                for ref in edges["cites"]:
                    if ref.startswith("spot."):
                        _require(incoming[ref]["annotated_by"] <= edges["uses_media"]
                                 and outgoing[ref]["shows"] <= edges["uses_trait"],
                                 f"wrong hotspot in exercise {key}")


def validate_graph(graph: dict) -> None:
    """Validate the interface plus types, references, evidence and release boundaries."""
    try:
        _require(set(graph) == {"schema_version", "version", "nodes", "edges"}
                 and type(graph["schema_version"]) is int and graph["schema_version"] == SCHEMA_VERSION
                 and re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(?:-dev\.[1-9][0-9]*)?", graph["version"]), "graph version")
        nodes = _index(graph["nodes"])
        _require(nodes.keys() and list(nodes) == sorted(nodes)
                 and {node["kind"] for node in nodes.values()} == KINDS, "node order or coverage")
        for key, node in nodes.items():
            prefixes, grades = TYPES[node["kind"]]
            _require(FIELDS <= node.keys() <= FIELDS | {"zh", "url"}
                     and key.startswith(tuple(prefixes.split())) and re.fullmatch(r"[A-Za-z0-9_.:-]+", key)
                     and node["confidence"] in grades.split()
                     and node["source"] in {s+".json" for s in SOURCES}
                     and _text(node["label"]) and ("zh" not in node or _text(node["zh"]))
                     and re.fullmatch(r"[0-9a-f]{64}", node["digest"])
                     and ("url" not in node or _url(node["url"])), f"malformed node {key}")
        outgoing = defaultdict(lambda: defaultdict(set))
        incoming = defaultdict(lambda: defaultdict(set))
        last = None
        for edge in graph["edges"]:
            a, rel, b = key = _triplet(edge)
            _require(set(edge) == {"source", "relation", "target"} and a != b
                     and a in nodes and b in nodes and (last is None or last < key),
                     f"dangling, duplicate or unordered edge {key}")
            src, dst = SIGNATURES[rel]
            _require(nodes[a]["kind"] in src.split() and nodes[b]["kind"] in dst.split(),
                     f"invalid edge direction or type {key}")
            outgoing[a][rel].add(b)
            incoming[b][rel].add(a)
            last = key
        _check_links(nodes, outgoing, incoming)
        # Every record must be reachable from the taxonomic root by browsing
        # adjacent records in either direction, including unillustrated terms.
        seen, pending = set(), ["inat:47158"]
        while pending:
            key = pending.pop()
            if key in seen:
                continue
            seen.add(key)
            for links in (outgoing[key], incoming[key]):
                for targets in links.values():
                    pending.extend(targets - seen)
        _require(seen == nodes.keys(), "unreachable graph component")
    except (KeyError, IndexError, TypeError, AttributeError) as exc:
        raise ValueError(f"graph: malformed graph or reference {exc}") from exc


def migrate_v0(snapshot: dict, version: str) -> dict:
    """Project a graphless v0.5 archive into schema 1, preserving the archive version.

    A caller may supply a manifest for an explicit consistency check. The input
    is immutable and must already have passed the release gates for that version.
    """
    _require("graph" not in snapshot and "schema_version" not in snapshot
             and snapshot.get("manifest", {}).get("version", version) == version,
             "expected a graphless source of the requested version")
    return build_graph(snapshot, version)


def graph_delta(previous: dict, current: dict) -> dict:
    """Emit only changed nodes, tombstones and differences in directed edge sets."""
    validate_graph(previous)
    validate_graph(current)
    before, after = (_index(g["nodes"]) for g in (previous, current))
    left, right = ({_triplet(e) for e in g["edges"]} for g in (previous, current))
    return dict(schema_version=SCHEMA_VERSION, base_version=previous["version"],
                version=current["version"], base_sha256=_digest(previous), sha256=_digest(current),
                remove_nodes=sorted(before.keys() - after.keys()),
                upsert_nodes=[after[k] for k in sorted(after) if before.get(k) != after[k]],
                remove_edges=[_edge(e) for e in sorted(left - right)],
                add_edges=[_edge(e) for e in sorted(right - left)])


def apply_delta(previous: dict, delta: dict) -> dict:
    """Apply a difference to its exact base. The caller retains the previous snapshot."""
    validate_graph(previous)
    try:
        _require(type(delta["schema_version"]) is int and delta["schema_version"] == SCHEMA_VERSION
                 and previous["version"] == delta["base_version"]
                 and _digest(previous) == delta["base_sha256"], "delta base mismatch")
        nodes = _index(previous["nodes"])
        for key in delta["remove_nodes"]:
            del nodes[key]
        nodes.update(_index(delta["upsert_nodes"]))
        edges = {_triplet(e) for e in previous["edges"]}
        for row in delta["remove_edges"]:
            edges.remove(_triplet(row))
        edges.update(_triplet(e) for e in delta["add_edges"])
        output = dict(schema_version=SCHEMA_VERSION, version=delta["version"],
                      nodes=[nodes[k] for k in sorted(nodes)], edges=[_edge(k) for k in sorted(edges)])
        validate_graph(output)
        _require(_digest(output) == delta["sha256"], "delta target mismatch")
        return output
    except (KeyError, IndexError, TypeError, AttributeError) as exc:
        raise ValueError(f"graph: malformed difference {exc}") from exc
