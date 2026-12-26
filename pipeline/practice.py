"""Generate bounded exercises only for reviewed image/structure associations."""
import json
from .config import DATA
from .quizzes import _shuffled, _split
from .release_checks import unique, require


def build_practice(media, atlas, quizzes):
    photos = unique(media, "media_id")
    traits = unique(atlas["traits"], "id")
    key = unique(atlas["key"], "order")
    pairs = json.loads((DATA/"morphology"/"pair-evidence.json").read_bytes())
    unique(pairs,"group")
    require({p["group"] for p in pairs}=={q["confusable_group"] for q in quizzes if q.get("confusable_group")}, "missing paired evidence")

    # Preserve test observations as a group. If a pair connects a training
    # and a test photo, the entire connected component becomes training.
    train = {m["source_record_id"] for m in media if _split(m["source_record_id"])=="train"}
    groups = []
    for pair in pairs:
        records=set()
        for side in ("left","right"):
            arm = pair[side]
            m = photos[arm["media_id"]]
            require(m["pair"]==pair["group"] and m["pair_side"]==side and m["adult_key"] and
                    "quiz" in m["review"]["approved_for"] and arm["trait_id"] in traits
                    and m["files"]["full_sha256"]==arm["image_sha256"],"invalid differential evidence")
            require(all(arm["prompt"][lang].strip() and arm["visible"][lang].strip() and pair["limit"][lang].strip() for lang in ("zh-CN","en")), "missing contrast evidence")
            records.add(m["source_record_id"])
        require(len(records)==2, "comparison reuses observation")
        groups.append(records)
    while True:
        old=len(train)
        for g in groups:
            if train & g:
                train.update(g)
        if len(train)==old:
            break
    def split(mid):
        return "train" if photos[mid]["source_record_id"] in train else "test"
    for q in quizzes:
        if q["media_ids"]:
            q["split"]=split(q["media_ids"][0])

    items = []
    def add(mode, mids, trait, options, answer, spot=None, group=None):
        primary=photos[mids[0]]
        qid="learn:"+mode+":"+(group or (spot["id"] if spot else primary["source_photo_id"]))
        require(len(set(options))==len(options)>=2 and options.count(answer)==1, "ambiguous choices")
        require(len({split(mid) for mid in mids})==1,"mixed observations")
        items.append(dict(id=qid,mode=mode,mediaIds=mids,observationIds=[photos[mid]["source_record_id"] for mid in mids],
                          order=primary["order"],trait=trait,split=split(mids[0]),options=_shuffled(options,qid),answer=answer,
                          **({"spot":spot["id"]} if spot else {}), **({"group":group} if group else {})))

    # Alternatives are illustrated structures, never stages, whole-body
    # silhouettes, sex, or properties that could coincide with the marked part.
    labels = {
        "head": ["compound","head"], "mouth":["mandible","palp"],
        "antennae":["club","thread","antenna","comb","elbow"],
        "thorax":["shield","thorax","pronotum","scutellum","prothorax"],
        "abdomen":["forceps","waist","abdomen","cerci","petiole","gaster"],
        "legs":["raptorial","tibia","femur"],
        "wings":["elytra","forewing","vein","pterostigma","haltere","tegmen","nodus"],
    }
    distractor_pool=[id_ for group_ids in labels.values() for id_ in group_ids]
    covered=set()
    for h in atlas["hotspots"]:
        mid=h["media_id"]
        m=photos[mid]
        if not (m["adult_key"] and m["species"] and "quiz" in m["review"]["approved_for"]):
            continue
        order, trait=m["order"],h["trait_id"]
        require(h["verification"]=="visual-checked" and h["full_sha256"]==m["files"]["full_sha256"] and
                h["order"]==order and traits[trait]["sources"], "unreviewed region")
        others = _shuffled([k for k in key if k!=order], h["id"])[:3]
        if mid not in covered:
            # Recognition is an evidence-enriched presentation of an order
            # task. Report overlap with legacy items rather than counting twice.
            add("recognition",[mid],trait,[order]+others,order,h)
            covered.add(mid)
        distractors=[]
        used={traits[trait]["group"]}
        for alt in _shuffled(distractor_pool,h["id"]):
            if traits[alt]["group"] not in used:
                used.add(traits[alt]["group"])
                distractors.append(alt)
                if len(distractors)==3:
                    break
        add("discovery",[mid],trait,[trait]+distractors,trait,h)
        if key[order]["trait_id"]==trait and traits[trait]["grade"]=="supporting":
            add("reasoning",[mid],trait,[trait]+distractors,trait,h)
            add("blind",[mid],trait,[order]+others,order,h)
    for pair in pairs:
        group=pair["group"]
        # This task associates a specific contrast with one photo, not a
        # species-level diagnosis. Rendering randomises left/right placement.
        target=_shuffled(["left","right"],group)[0]
        mids=[pair[target]["media_id"],pair["right" if target=="left" else "left"]["media_id"]]
        add("differential",mids,pair[target]["trait_id"],mids,mids[0],group=group)
    unique(items,"id")
    require({i['mode'] for i in items}=={"recognition","reasoning","differential","blind","discovery"},"incomplete modes")
    return {"schema_version":1,"pairs":pairs,"items":items}

