"""Read-only release comparison. Use a clone containing the annotated tags.

    python scripts/audit-coverage.py --through 6 --out coverage.json

Use --through 4 --candidate d35239e to add the next candidate without
calling that commit a release. This checks Git objects, not the live site.
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess as sp


def require(test, label):
    if not test:
        raise ValueError(label)


def git(repo, *args):
    return sp.check_output(["git", "-C", str(repo), *args])


def histogram(values):
    return dict(sorted(Counter("unknown" if v is None else str(v) for v in values).items()))


def unique(rows, field):
    data = {x[field]: x for x in rows}
    require(len(data) == len(rows), "duplicate " + field)
    return data


def verify_images(repo, sha, media, memo):
    tree = {}
    for line in git(repo, "ls-tree", "-r", sha, "app/public/assets").decode().splitlines():
        meta, name = line.split("\t", 1)
        if name.endswith(".webp"):
            tree[name] = meta.split()[2]
    expected = {}
    for m in media:
        for key in ("thumb", "full"):
            name = "app/public/" + m["files"][key + "_webp"]
            require(name not in expected, "file shared " + name)
            expected[name] = m["files"][key + "_sha256"]
    require(set(tree) == set(expected), "unlisted or missing WebP in " + sha)
    with sp.Popen(["git", "-C", str(repo), "cat-file", "--batch"],
                  stdin=sp.PIPE, stdout=sp.PIPE) as p:
        try:
            for name, digest in expected.items():
                oid = tree[name]
                if oid not in memo:
                    p.stdin.write((oid + "\n").encode("ascii"))
                    p.stdin.flush()
                    path, kind, size = p.stdout.readline().split()
                    require(path.decode() == oid and kind == b"blob", "missing blob " + name)
                    data = p.stdout.read(int(size))
                    require(p.stdout.read(1) == b"\n" and len(data) == int(size), "truncated " + name)
                    memo[oid] = sha256(data).hexdigest()
                require(memo[oid] == digest, "image digest " + name)
        finally:
            p.stdin.close()
    require(p.returncode == 0, "git cat-file failed")
    return len(expected)


def coverage(repo, ref, number, tagged, memo, history):
    sha = git(repo, "rev-parse", "--verify", ref + "^{commit}").decode().strip()
    version = f"0.{number}.0"
    if tagged:
        require(git(repo, "cat-file", "-t", ref).strip() == b"tag", "not annotated " + ref)
    def read(path):
        return git(repo, "show", sha + ":" + path)
    root = "app/public/data/"
    manifest = json.loads(read(root + "manifest.json"))
    require(manifest["version"] == version, "version " + ref)
    data = {}
    for filename, digest in manifest["checksums"].items():
        raw = read(root + filename)
        require(sha256(raw).hexdigest() == digest, "checksum " + filename)
        if filename.endswith(".json"):
            data[filename[:-5]] = json.loads(raw)
    media = data["media"]
    photos = unique(media, "media_id")
    taxa = unique(data["taxa"], "taxon_id")
    credits = unique(json.loads(read("ATTRIBUTIONS.json"))["images"], "media_id")
    require(set(photos) == set(credits), "credits " + ref)
    for m in media:
        c = credits[m["media_id"]]
        require(c["source_page_url"] == m["source_page_url"] and
                c["license_code"] == m["license"]["code"] and c["license_url"] == m["license"]["url"]
                and c["creator"] == m["attribution"]["creator"] and c["credit_text"], "credit mismatch")
        if "full_sha256" in c:
            require(c["full_sha256"] == m["files"]["full_sha256"] and
                    c["thumb_sha256"] == m["files"]["thumb_sha256"], "credit hash")
    by_species = defaultdict(list)
    for m in media:
        tid = m["taxon_id"]
        if m["species"] and taxa[tid]["rank"] == "species":
            by_species[tid].append(m)
    def rank_count(rank):
        return len({taxa[k]["lineage"][rank]["taxon_id"] for k in by_species if rank in taxa[k]["lineage"]})
    def annotation(key):
        return {"images": histogram(m.get(key) for m in media),
                "observations_with_value": len({m["source_record_id"] for m in media if m.get(key)})}
    original = {k: m["integrity"]["sha256_original"] for k, m in photos.items()}
    removed = set(history) - set(original)
    require(all(original[k] == history[k] for k in set(history) & set(original)), "silent photo change")
    history.clear()
    history.update(original)
    result = {
        "version": version, "commit": sha, "tag": "v" + version if tagged else None,
        "tag_object": git(repo, "rev-parse", ref).decode().strip() if tagged else None,
        "manifest_checksums": len(manifest["checksums"]),
        "orders": rank_count("order"), "families": rank_count("family"), "genera": rank_count("genus"),
        "species": len(by_species), "non_species_images": len(media) - sum(map(len, by_species.values())),
        "photo_ids": len({m["source_photo_id"] for m in media}),
        "input_sha256": len(set(original.values())),
        "full_sha256": len({m["files"]["full_sha256"] for m in media}),
        "phash": len({m["phash"] for m in media}),
        "checked_webp": verify_images(repo, sha, media, memo),
        "observations": len({m["source_record_id"] for m in media}),
        "photos_per_species": histogram(map(len, by_species.values())),
        "observations_per_species": histogram(len({x["source_record_id"] for x in group})
                                              for group in by_species.values()),
        "removed_since_previous": sorted(removed), "photo_licences": histogram(m["license"]["code"] for m in media),
        "source_confidence": histogram(m["identification_confidence"] for m in media),
        "life_stage": annotation("life_stage"), "sex": annotation("sex"),
        "legacy_terms": sum(map(len, data["morphology"]["trait_groups"].values())),
        "legacy_diagnostic_lines": sum(len(x["features_zh"]) for x in data["morphology"]["order_diag"].values()),
        "legacy_quizzes": histogram(x["mode"] for x in data["quizzes"]),
        "legacy_quiz_split": histogram(x["split"] for x in data["quizzes"]),
        "comparison_groups": len({x["confusable_group"] for x in data["quizzes"] if x.get("confusable_group")}),
    }
    require(len(media) == result["photo_ids"] == result["input_sha256"] == result["full_sha256"], "duplicate photo")
    if number >= 2:
        q = json.loads(read("data/intake/quarantine.json"))
        withdrawn = {"med:" + str(v["photo"]) for v in q["withdrawn"]}
        require(removed <= withdrawn and not (withdrawn & set(photos)), "unexplained removal")
        observations = {m["source_record_id"]: m["observation_license"] for m in media}
        eligible = {"cc0", "cc-by"}
        require(all(m["observation_license"] in eligible or not
                    (m.get("sex") or m.get("life_stage") or m.get("annotation_source")) for m in media),
                "restricted observation annotation")
        atlas = data["atlas"]
        traits = unique(atlas["traits"], "id")
        marks = unique(atlas["hotspots"], "id")
        require(all(h["trait_id"] in traits and h["verification"] == "visual-checked" and
                    photos[h["media_id"]]["files"]["full_sha256"] == h["full_sha256"]
                    for h in marks.values()), "hotspot binding")
        require(all(t["confidence"] and t["verification"] and t["sources"]
                    and set(t["sources"]) <= set(atlas["sources"])
                    and all(t[k][lang] for k in ("definition", "name", "scope", "limit", "positive", "negative")
                            for lang in ("zh-CN", "en")) for t in traits.values()), "trait support")
        evidence = [r for tid in by_species for r in taxa[tid].get("name_evidence", [])]
        result.update(
            observation_licences=histogram(observations.values()), withdrawal_history=sorted(withdrawn),
            excluded_candidates=len(q["excluded"]), withheld_names=len(q.get("withheld_names", [])),
            name_grades=histogram(x["grade"] for x in evidence),
            species_with_zh_evidence=sum(bool(taxa[k].get("name_evidence")) for k in by_species),
            community_names=histogram(lang for k in by_species for lang, n in taxa[k]["common_names"].items()
                                      if n["verification"] == "community-unverified"),
            traits=len(traits), sources_in_atlas=len(atlas["sources"]),
            annotated_traits=len({h["trait_id"] for h in marks.values()}),
            annotated_media=len({h["media_id"] for h in marks.values()}),
            hotspots=len(marks), key_orders=len({k["order"] for k in atlas["key"]}),
            key_eligible_images=sum(bool(m.get("adult_key")) for m in media),
        )
    if "taxonomy" in data:
        tree = data["taxonomy"]
        nodes = unique(tree["nodes"], "id")
        species_nodes = [n for n in nodes.values() if n["rank"] == "species"]
        for n in nodes.values():
            seen = set()
            while n["parent"]:
                require(n["id"] not in seen, "tree cycle")
                seen.add(n["id"])
                n = nodes[n["parent"]]
        aligned = [n for n in species_nodes if n["status"] == "aligned"]
        require(len(aligned) == len({n["accepted"] for n in aligned}), "accepted name collision")
        result.update(tree_nodes=len(nodes), species_status=histogram(n["status"] for n in species_nodes),
                      imaged_species_status=histogram(nodes[k]["status"] for k in by_species),
                      family_keys=len(tree["families"]), synonym_records=sum(len(n["synonyms"]) for n in species_nodes),
                      synonym_targets=sum(bool(n["synonyms"]) for n in species_nodes))
    if "practice" in data:
        items = data["practice"]["items"]
        unique(items, "id")
        ensure = lambda x: len(x["options"]) == len(set(x["options"])) and x["options"].count(x["answer"]) == 1
        require(all(ensure(x) for x in items), "practice answer")
        new = {(tuple(x["mediaIds"]), x["answer"]) for x in items}
        old = {(tuple(x["media_ids"]), x["answer"]) for x in data["quizzes"] if x["media_ids"]}
        old_modes = {}
        for m in ("taxonomy", "comparison"):
            keys = {(tuple(x["media_ids"]), x["answer"]) for x in data["quizzes"] if x["mode"] == m}
            old_modes[m] = len(keys & new)
        groups = {}
        for s in ("train", "test"):
            groups[s] = ({obs for q in items if q["split"] == s for obs in q["observationIds"]} |
                         {photos[mid]["source_record_id"] for q in data["quizzes"] if q["split"] == s
                          for mid in q["media_ids"]})
        require(groups["train"].isdisjoint(groups["test"]), "split leakage")
        result.update(practice_modes=histogram(q["mode"] for q in items),
                      practice_split=histogram(q["split"] for q in items),
                      shared_photo_answer_by_legacy_mode=old_modes, shared_photo_answer_keys=len(old & new),
                      distinct_practice_photo_answer_keys=len(new),
                      combined_observations_by_split={k: len(v) for k, v in groups.items()})
    if "ecology" in data:
        e, g = data["ecology"], data["geography"]
        a, b = e["supplement"]["records"], e["supplement"]["exercises"]
        records = e["facts"] + e["relationships"] + a + b
        require(set(unique(records, "id")) == set(e["evidence"]), "missing evidence")
        for r in records:
            ev = e["evidence"][r["id"]]
            raw = json.dumps(r, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
            require(ev["confidence"] and ev["anchor"] and ev["digest"] == sha256(raw).hexdigest(),
                    "eco evidence " + r["id"])
        obs = unique(g["observations"], "observation")
        require(all(x["license"] in {"cc0", "cc-by"} and x["observer"] and x["source"] and
                    not {"latitude", "longitude", "country", "coordinates", "location"} & set(x)
                    for x in obs.values()), "geography")
        def ids(rows):
            return {r["taxon_id"] for r in rows}
        result.update(ecology_species=len(ids(e["facts"])), ecology_facts=len(e["facts"]),
                      ecology_evidence=len(records), ecology_relationships=len(e["relationships"]),
                      ecology_topics=histogram(f["topic"] for f in e["facts"]),
                      ecology_held=len(json.loads(read("data/ecology/review.json"))["held"]),
                      habitats=len(e["habitats"]), field_modes=histogram(x["mode"] for x in b),
                      range_categories=histogram(x["category"] for f in e["facts"] for x in f.get("range_status", [])),
                      continents=histogram(x["continent"] for x in obs.values()),
                      months=histogram(x["month"] for x in obs.values()),
                      geography_counts=g["counts"], geography_species=len(ids(obs.values())),
                      geography_also_in_ecology=len(ids(e["facts"]) & ids(obs.values())),
                      geography_licences=histogram(x["license"] for x in obs.values()))
    return result


def main():
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("--through", type=int, choices=range(1, 7), required=True,
                    help="Last annotated tag to inspect, e.g. 5 for v0.5.0")
    ap.add_argument("--candidate", help="Optional extra commit SHA for the following version")
    ap.add_argument("--tags-from", default=".", help="Local repository with the annotated tags")
    ap.add_argument("--out", type=Path, help="Write JSON to this path instead of stdout")
    args = ap.parse_args()
    memo, history = {}, {}
    data = [coverage(args.tags_from, f"refs/tags/v0.{i}.0", i, True, memo, history)
            for i in range(1, args.through + 1)]
    if args.candidate:
        require(re.fullmatch("[a-f0-9]{7,40}", args.candidate), "invalid candidate SHA")
        data.append(coverage(".", args.candidate, args.through + 1, False, memo, history))
    report = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        args.out.write_text(report, encoding="utf-8", newline="\n")
    else:
        print(report, end="")


if __name__ == "__main__":
    main()
