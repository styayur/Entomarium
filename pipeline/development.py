"""Evidence-bound life cycles. Do not infer individual transitions from images."""
import json
from .intake import require, index
from .config import DATA

SEQUENCES = {"complete": ["egg","larva","pupa","adult"],
             "incomplete": ["egg","nymph","adult"], "ametabolous": ["egg","juvenile","adult"]}


def ontogeny(supplement, tree, media):
    source = json.loads((DATA/"ecology/development.json").read_bytes())
    refs = {**source["sources"]}
    species = index(tree["nodes"], "id")
    plates = index(media,"media_id")
    cycles = []
    for r in [*supplement["records"], source["silverfish"], *source.get("accounts",[])]:
        if not r.get("stages"):
            continue
        tid = r["taxon_id"]
        n = species[tid]
        require(n["status"]=="aligned" and n["name"]==r["scientific_name"] and n["count"]>0
                and r["stages"]==SEQUENCES[r["metamorphosis"]] and r["sources"], "unsupported life cycle")
        row = {k:r[k] for k in ("id","taxon_id","scientific_name","summary","stages","limit","metamorphosis","sources")}
        require(all(row["limit"][lang].strip() for lang in ("zh-CN","en")), "missing life history scope")
        for sid in r["sources"]:
            if sid not in refs:
                refs[sid] = supplement["sources"][sid]
        row["notes"] = source["notes"].get(tid, [])
        for note in [row, *row["notes"]]:
            require(note["sources"] and all(refs[k]["url"].startswith("https://") and refs[k]["section"]
                                            and refs[k]["title"] for k in note["sources"])
                    and all(note["summary"][lang].strip() for lang in ["zh-CN","en"])
                    and ("stage" not in note or note["stage"] in row["stages"]), "unsupported stage claim")
        row["views"] = []
        for v in source["views"]:
            if v["taxon_id"] != tid:
                continue
            p = plates[v["media_id"]]
            require(p["taxon_id"]==tid and p["life_stage"]==v["stage"] and v["stage"] in row["stages"]
                    and p["files"]["full_sha256"]==v["sha256"] and p["annotation_source"]
                    and p["observation_license"] in ("cc0","cc-by")
                    and p["identification_confidence"]=="research_grade", "stage evidence drift")
            row["views"].append(v)
        row["confidence"] = "source_report"
        cycles.append(row)
    require(len(index(cycles,"id"))==len(index(cycles,"taxon_id"))==len(cycles)
            and set(source["notes"]) <= {r["taxon_id"] for r in cycles}
            and len(index(source["views"],"media_id"))==sum(len(r["views"]) for r in cycles), "orphan stage evidence")
    return dict(cycles=cycles,sources=refs)
