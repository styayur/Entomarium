"""Quiz-item generation (spec P2/P4), evidence-tiered.

Design decisions to protect scientific integrity:
- ORDER-level answers are asserted from research-grade species IDs (reliable: a
  correctly-identified species always sits in a known order). We do NOT ask
  species-level ID from a single photo (lookalikes) — that would exceed evidence.
- Each media_id lands in exactly one train/test split (no leakage).
- Comparison items only for the 6 curated confusable pairs (real images both sides).
- Morphology items are knowledge/trend items (never fake pixel-localisation).

Runs as part of build; also importable.
"""
from __future__ import annotations
import hashlib
import json
from typing import Optional

from . import config
from .knowledge import ORDER_DIAG, COMPARISON_NOTES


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
        sp_split = _split(qid)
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
            split = _split(qid)
            media_split[m["media_id"]] = split
            # answer = this side's order; the other option = other side's order
            other = "left" if side == "right" else "right"
            opts = _shuffled([
                {"option_id": p["left"]["order"], "label": {"zh-CN": ORDER_DIAG[p["left"]["order"]]["zh"], "en": p["left"]["order"]}},
                {"option_id": p["right"]["order"], "label": {"zh-CN": ORDER_DIAG[p["right"]["order"]]["zh"], "en": p["right"]["order"]}},
            ], qid)
            note = COMPARISON_NOTES[pid]
            quizzes.append({
                "quiz_id": qid, "mode": "comparison", "type": "pair_discriminate",
                "media_ids": [m["media_id"]], "confusable_group": pid,
                "prompt": {"zh-CN": f"对比组「{p['zh']}」：这件应归为？", "en": f"Confusable set “{p['en']}”: which is this?"},
                "options": opts, "answer": p[side]["order"],
                "explanation": {"zh-CN": note["zh"], "en": note["en"], "diagnostic_basis": note["basis"]},
                "evidence": {"tier": "curated-teaching", "answer_rank": "order"},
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
    others = [ORDER_DIAG[o]["features_en"][0] for o in ORDER_DIAG if o != order]
    correct_en = diag["features_en"][0]
    correct_zh = diag["features_zh"][0]
    distractors = _shuffled([f for f in others if f != correct_en], qid)[:3]
    # pair en/zh loosely; zh label falls back to en for distractors
    opts = [{"option_id": "a", "label": {"zh-CN": correct_zh, "en": correct_en}}]
    for i, d in enumerate(distractors, start=1):
        opts.append({"option_id": chr(ord('b') + i - 1), "label": {"zh-CN": d, "en": d}})
    opts = _shuffled(opts, qid + "x")
    return {
        "quiz_id": qid, "mode": "morphology", "type": "trait_select", "media_ids": [],
        "prompt": {"zh-CN": f"{diag['zh']}（{order}）的定义性特征是下列哪一项？",
                   "en": f"Which is a defining feature of {order} ({diag['en']})?"},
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
