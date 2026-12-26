"""Quiz-item generation (spec P2/P4), evidence-tiered.

Design decisions to protect scientific integrity:
- ORDER-level answers are asserted from research-grade species IDs (reliable: a
  correctly-identified species always sits in a known order). We do NOT ask
  species-level ID from a single photo (lookalikes) — that would exceed evidence.
- Each media_id lands in exactly one train/test split (no leakage).
- Comparison items only for the curated confusable pairs (real images both sides).
- Morphology items are knowledge/trend items (never fake pixel-localisation).

Runs as part of build; also importable.
"""
from __future__ import annotations
import hashlib
import json

from . import config
from .knowledge import ORDER_DIAG, COMPARISON_NOTES


# Visual decisions apply independently of community life-stage annotations.
VISUAL_EXCLUSIONS = json.loads((config.DERIVED / "adult-exclusions.json").read_bytes())
EXCLUDE = set(VISUAL_EXCLUSIONS) | {
    "med:777826162", "med:777758545", "med:777266647", "med:777260432",
    "med:777392127", "med:777884671",
    "med:777956274",  # gall
    "med:777756114", "med:777417605",  # diagnostic structures concealed
    "med:777111313", "med:776179042", "med:776713992",  # oothecae
    "med:777898425", "med:777946270", "med:777868701",  # juvenile, distant, rear view
    "med:777720925", "med:777625388", "med:777890077",  # focus or occlusion
    "med:776202186", "med:776296043", "med:776511867",
}


def _seed_int(s: str) -> int:
    return int(hashlib.sha256(s.encode()).hexdigest(), 16)


def _shuffled(items: list, seed: str) -> list:
    """Deterministic Fisher-Yates with an integer seed derived from `seed`."""
    arr = list(items)
    h = _seed_int(seed)
    for i in range(len(arr) - 1, 0, -1):
        h = (h * 1103515245 + 12345) & 0x7FFFFFFF
        j = h % (i + 1)
        arr[i], arr[j] = arr[j], arr[i]
    return arr


def _split(seed: str, ratio: int = 70) -> str:
    return "train" if (_seed_int(seed) % 100) < ratio else "test"


def _order_options() -> list[dict]:
    return [{"option_id": name, "label": {"zh-CN": ORDER_DIAG[name]["zh"], "en": name}}
            for name in ORDER_DIAG]


def build_quizzes(media: list[dict], orders: dict) -> tuple[list[dict], dict]:
    """media: normalized release records (with order, species, media_id, kind, pair)."""
    media = [m for m in media if "quiz" in m["review"]["approved_for"] and m["media_id"] not in EXCLUDE
             and m["species"] and m["identification_confidence"] == "research_grade"]
    quizzes: list[dict] = []
    media_split: dict[str, str] = {}   # enforce no cross-split media reuse
    errors: dict[str, int] = {"skipped_media": 0}

    # --- order_identify : one representative image per species -------------
    by_species: dict[str, dict] = {}
    for m in media:
        if m.get("pair"):
            continue
        sp = f"{m['taxon_id']}"
        # prefer 'observation' kind, else any; keep first per species
        if sp not in by_species:
            by_species[sp] = m

    for sp, m in by_species.items():
        order = m["order"]
        if order not in ORDER_DIAG:
            errors["skipped_media"] += 1
            continue
        qid = f"q:{m['media_id'].replace('med:', 'o')}"
        sp_split = _split(m["source_record_id"])
        media_split[m["media_id"]] = sp_split
        diag = ORDER_DIAG[order]
        opts = _shuffled(_order_options(), qid)
        quizzes.append({
            "quiz_id": qid,
            "mode": "taxonomy",
            "type": "order_identify",
            "media_ids": [m["media_id"]],
            "prompt": {"zh-CN": "这件标本属于哪个目？", "en": "Which insect order is this specimen?"},
            "options": opts,
            "answer": order,
            "explanation": {
                "zh-CN": f"{diag['zh']}：" + "；".join(diag["features_zh"]) + f"。提示：{diag['caveat_zh']}",
                "en": f"{diag['en']}: " + "; ".join(diag["features_en"]) + f". Caveat: {diag['caveat_en']}",
                "diagnostic_basis": "研究级物种鉴定（iNaturalist 社区共识鉴定）；物种已知则其所属目确定，故以目级作答。",
            },
            "evidence": {"tier": "research_grade", "answer_rank": "order"},
            "split": sp_split,
            "review": "auto",
        })

    # --- comparison pair_discriminate : 2-option, both sides real ----------
    pair_name = {p["id"]: p for p in config.CONFUSABLE_PAIRS}
    pair_media: dict[tuple, list] = {}
    for m in media:
        if m.get("pair"):
            pair_media.setdefault((m["pair"], m.get("pair_side")), []).append(m)
    for (pid, side), ms in pair_media.items():
        p = pair_name.get(pid)
        if not p:
            continue
        for m in ms:
            if m["media_id"] in media_split:      # already used in a taxonomy item
                continue
            qid = f"q:{m['media_id'].replace('med:', 'c')}"
            split = _split(m["source_record_id"])
            media_split[m["media_id"]] = split
            # Within one order the two order names coincide. Ask which of
            # the two recorded families supplied the image. No open-world ID.
            same = p["left"]["order"] == p["right"]["order"]
            rank = "family" if same else "order"
            names = [p[k]["name" if same else "order"] for k in ("left", "right")]
            opts = _shuffled([{"option_id": name, "label": {
                "zh-CN": name if same else ORDER_DIAG[name]["zh"], "en": name}} for name in names], qid)
            if m[rank] != names[0 if side == "left" else 1]:
                raise ValueError(f"{pid}: inconsistent {side} reference")
            note = COMPARISON_NOTES[pid]
            quizzes.append({
                "quiz_id": qid, "mode": "comparison", "type": "pair_discriminate",
                "media_ids": [m["media_id"]], "confusable_group": pid,
                "prompt": ({"zh-CN": f"「{p['zh']}」仅比较这两科。照片来自哪一科的记录？",
                            "en": f"{p['en']} · Which of these two families is recorded for the photo?"} if same else
                           {"zh-CN": f"「{p['zh']}」这件标本属于哪个目？", "en": f"{p['en']} · Which order?"}),
                "options": opts, "answer": m[rank],
                "explanation": {"zh-CN": note["zh"], "en": note["en"], "diagnostic_basis": note["basis"]},
                "evidence": {"tier": "curated-teaching", "answer_rank": rank},
                "split": split, "review": "auto",
            })

    # --- morphology trait_select : knowledge items, trend-safe -------------
    for order, diag in ORDER_DIAG.items():
        qid = f"q:morph:{order}"
        quizzes.append(_morph_item(order, diag, qid))

    _ensure_no_duplicate_media_in_quiz(quizzes)
    stats = {
        "total": len(quizzes),
        "by_mode": {},
        "by_split": {"train": sum(1 for q in quizzes if q["split"] == "train"),
                     "test": sum(1 for q in quizzes if q["split"] == "test")},
        "distinct_media_used": len({mid for q in quizzes for mid in q["media_ids"]}),
        "skipped_media": errors["skipped_media"],
    }
    for q in quizzes:
        stats["by_mode"][q["mode"]] = stats["by_mode"].get(q["mode"], 0) + 1
    return quizzes, stats


def _morph_item(order: str, diag: dict, qid: str) -> dict:
    # Build a 4-option "which is a defining feature" from the order's feature list,
    # with distractors drawn from OTHER orders' defining features.
    others = [d for o,d in ORDER_DIAG.items() if o != order]
    correct_en = diag["features_en"][0]
    correct_zh = diag["features_zh"][0]
    distractors = _shuffled([f for f in others if f["features_en"][0] != correct_en], qid)[:3]
    opts = [{"option_id": "a", "label": {"zh-CN": correct_zh, "en": correct_en}}]
    for i, d in enumerate(distractors, start=1):
        opts.append({"option_id": chr(ord('b') + i - 1), "label": {"zh-CN": d["features_zh"][0], "en": d["features_en"][0]}})
    opts = _shuffled(opts, qid + "x")
    return {
        "quiz_id": qid, "mode": "morphology", "type": "trait_select", "media_ids": [],
        "prompt": {"zh-CN": f"{diag['zh']}（{order}）的典型形态线索是下列哪一项？",
                   "en": f"Which is a typical clue for {order} ({diag['en']})?"},
        "options": opts, "answer": "a",
        "explanation": {"zh-CN": "；".join(diag["features_zh"]) + f"。注意：{diag['caveat_zh']}",
                        "en": "; ".join(diag["features_en"]) + f". Note: {diag['caveat_en']}",
                        "diagnostic_basis": "形态特征为教材共识（见参考著作），个别类群存在例外。"},
        "evidence": {"tier": "curated-teaching", "answer_rank": "order"},
        "split": _split(qid), "review": "auto",
    }


def _ensure_no_duplicate_media_in_quiz(quizzes: list[dict]) -> None:
    seen: set[str] = set()
    drop = set()
    for q in quizzes:
        for mid in q["media_ids"]:
            if mid in seen:
                drop.add(q["quiz_id"])
            seen.add(mid)
    quizzes[:] = [q for q in quizzes if q["quiz_id"] not in drop]
