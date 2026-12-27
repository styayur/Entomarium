"""Offline admission of species accounts. Claims are specific to each cited source."""
import json
import hashlib
from datetime import datetime
from urllib.parse import urlparse, urldefrag
from . import config
from .intake import index, require

DIR = config.DATA / "ecology"
LANGS = ("zh-CN","en")
MODES = {"life_cycle","relationship","habitat","morphology_function"}
STAGES = {"complete":["egg","larva","pupa","adult"], "incomplete":["egg","nymph","adult"]}


def digest(value):
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",",":"))
    return hashlib.sha256(canonical.encode()).hexdigest()


def bilingual(*values):
    for value in values:
        require(set(value) == set(LANGS) and all(isinstance(v,str) and v.strip()
                for v in value.values()), "missing bilingual text")


def check_source(s):
    url = urlparse(s["url"])
    require(url.scheme == "https" and url.hostname and not url.username and s["title"].strip()
            and s["section"].strip() and datetime.fromisoformat(s["checked_at"]).tzinfo,
            "untraceable ecological source")


def validate(accounts, audit, supplement, review, media, tree, atlas):
    taxa = {t["id"]: t["name"] for t in tree["nodes"] if t["rank"]=="species" and t["status"]=="aligned"}
    photos = index(media,"media_id")
    traits = index(atlas["traits"],"id")
    spots = index(atlas["hotspots"],"id")
    evidence = audit["evidence"]
    require(all(x["schema_version"] == 1 for x in [accounts,audit,supplement,review])
            and audit["independent_agent_review"] is True and review["independent_ai_review"] is True
            and audit["candidate_sha256"]==supplement["species_file_sha256"]==review["species_file_sha256"]
            and audit["expert_signoff"] is False and review["expert_signoff"] is False, "unreviewed ecology")
    held = index(audit["held"],"index")
    require(not held.keys() & index(evidence.values(),"index").keys(), "held claim in release")
    sources = accounts["sources"]
    require(digest(sources)==audit["source_digest"],"changed ecology references")
    for source in sources.values():
        check_source(source)
        require(source["access"] and source["evidence_urls"] and all(u.startswith("https://") for u in source["evidence_urls"]),
                "incomplete evidence links")
    for x in accounts["habitats"].values():
        bilingual(x)
    facts = index(accounts["facts"],"id")
    relations = index(accounts["relationships"],"id")
    require(facts.keys().isdisjoint(relations) and facts.keys() | relations.keys()==evidence.keys(),
            "unreviewed or missing account")
    species = {x["taxon_id"] for x in facts.values()}

    def identity(x):
        tid = x["taxon_id"]
        require(tid in species and taxa.get(tid)==x["scientific_name"], "unresolved ecological identity")

    def links(x, refs):
        require(x["sources"] and set(x["sources"]) <= refs.keys(),"missing ecological citation")
        bilingual(x["region"],x["summary"],x["limit"])

    used=set()
    for x in [*facts.values(), *relations.values()]:
        links(x,sources)
        used.update(x["sources"])
        if x["id"] in facts:
            identity(x)
            m = photos.get(x["media_id"])
            require(m and x["rank"]=="species" and m["species"]==x["scientific_name"]
                    and m["taxon_id"]==x["taxon_id"] and m["order"]==x["order"],"wrong collection link")
            require(bool(x["habitats"]) == (x["topic"]=="habitat") and
                    set(x["habitats"]) <= accounts["habitats"].keys(),"habitat mismatch")
            require(bool(x.get("range_status")) == (x["topic"]=="distribution"), "range mismatch")
            for region in x.get("range_status",[]):
                require(region["category"] in {"native","introduced","invasive","literature"},
                        "unsupported range inference")
                bilingual(region["region"])
        else:
            identity(x["from"])
            identity(x["to"])
            require(x["from"]["taxon_id"]!=x["to"]["taxon_id"] and x["evidence_type"],"invalid relation")
        a = evidence[x["id"]]
        require(a["id"]==x["id"] and a["anchor"] and a["status"]=="cross_checked"
                and a["confidence"]=="source_report" and a["digest"]==digest(x),"ecology review mismatch")
    require(used==sources.keys(),"unused reference")

    refs=supplement["sources"]
    require(refs.keys()==review["sources"].keys(),"unverified field source")
    for key, s in refs.items():
        check_source(s)
        v = review["sources"][key]
        require(urldefrag(v["url"]).url in {urldefrag(s["url"]).url,s.get("alternative_url")}
                and v["section"] and v["scope"] in
                {"relevant_passages","full_text_passages","web_indexed_text"},"source mismatch")
    visual=review["image_review"]
    require(visual["observed"] and visual["hotspot_id"] in spots and
            spots[visual["hotspot_id"]]["media_id"]==visual["media_id"] and
            visual["full_sha256"]==photos[visual["media_id"]]["files"]["full_sha256"]==
            spots[visual["hotspot_id"]]["full_sha256"],"unverified field illustration")
    records = index(supplement["records"],"id")
    games = index(supplement["exercises"],"id")
    require(records.keys().isdisjoint(games) and not evidence.keys() & (records.keys() | games.keys()),
            "overlapping evidence IDs")
    require({g["mode"] for g in games.values()}==MODES, "incomplete ecology modes")
    for x in records.values():
        identity(x)
        links(x,refs)
        require(set(x.get("trait_ids",[])) <= traits.keys(), "unlinked structure")
        for k in x.get("hotspot_ids",[]):
            spot=spots[k]
            require(photos[spot["media_id"]]["taxon_id"]==x["taxon_id"]
                    and spot["trait_id"] in x["trait_ids"], "wrong ecological hotspot")
        if x["topic"]=="life_cycle":
            require(x["metamorphosis"] in STAGES and STAGES[x["metamorphosis"]]==x["stages"],
                    "invalid life cycle")
        if "relationship_id" in x:
            pair = relations[x["relationship_id"]]
            for end in ["from","to"]:
                identity(x[end])
                require(x[end]["taxon_id"]==pair[end]["taxon_id"], "reversed interaction")
    prompts=set()
    for g in games.values():
        bilingual(g["prompt"],g["explanation"])
        evidence_rows=[records[r] for r in g["record_ids"]]
        require(g["mode"] in {x["topic"] for x in evidence_rows} and g["sources"] and
                set(g["sources"]) <= {s for x in evidence_rows for s in x["sources"]},"missing lesson evidence")
        require(set(g.get("trait_ids",[])) <= {t for x in evidence_rows for t in x.get("trait_ids",[])}
                and set(g.get("relationship_ids",[])) <= {x.get("relationship_id") for x in evidence_rows},
                "unsupported lesson link")
        require(bool(g.get("media_id"))==bool(g.get("hotspot_ids")),"unanchored specimen prompt")
        for h in g.get("hotspot_ids",[]):
            require(spots[h]["media_id"]==g["media_id"] and
                    any(h in x.get("hotspot_ids",[]) for x in evidence_rows),"wrong photo")
        choices=index(g["options"],"id")
        require(len(choices)>=2 and g["answer_id"] in choices,"invalid answer")
        for c in choices.values():
            bilingual(c["label"])
        for lang in LANGS:
            q=g["prompt"][lang]
            require(q not in prompts and len({c["label"][lang].strip().casefold() for c in choices.values()})
                    ==len(choices),"duplicate question or choice")
            prompts.add(q)
    for field, items in [("records",records),("exercises",games)]:
        decisions=index(review[field],"id")
        require(items.keys()==decisions.keys(),"missing field review")
        for key, item in items.items():
            a=decisions[key]
            require(a["status"]=="verified" and a["decision"]=="accept" and a["anchor"] and a["sha256"]==digest(item)
                    and a["sources"]==item["sources"],"field approval mismatch")
            if field=="exercises":
                require(a["answer_id"]==item["answer_id"],"answer not approved")
    require(digest(supplement)==audit["supplement_digest"], "supplement changed")
    return dict(ecology_species=len(species), ecology_facts=len(facts), relationships=len(relations),
                habitats=len(accounts["habitats"]), field_items=len(games), field_modes=len(MODES),
                field_records=len(records), ecology_sources=len({v["url"] for v in [*refs.values(),*sources.values()]}))


def build_ecology(media, tree, atlas):
    def read(name):
        return json.loads((DIR/(name+".json")).read_bytes())
    accounts, audit = read("accounts"),read("review")
    supplement,review = read("supplement"),read("field-review")
    counts=validate(accounts,audit,supplement,review,media,tree,atlas)
    evidence={k:{field:r[field] for field in ("status","anchor","confidence","digest")}
              for k,r in audit["evidence"].items()}
    for name in ["records","exercises"]:
        for r in review[name]:
            evidence[r["id"]]=dict(status="cross_checked",anchor=r["anchor"],
                                   confidence="source_report",digest=r["sha256"])
    supplement=dict(supplement,status="cross_checked")
    from .odontraits import add_accounts
    add_accounts(accounts,evidence,counts,tree,media)
    from . import pollinators
    pollinators.add_accounts(accounts,evidence,counts,tree,media)
    from .development import ontogeny
    development = ontogeny(supplement, tree, media)
    counts.update(life_cycles=len(development["cycles"]),stage_views=sum(len(r["views"]) for r in development["cycles"]))
    return dict(accounts,supplement=supplement,evidence=evidence,counts=counts,ontogeny=development)

