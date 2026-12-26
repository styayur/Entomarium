"""Stage 2 — Download compliant photos, validate, WebP-encode, dedup (spec 4.5/4.3).

For each collection candidate: fetch large.jpg, verify integrity + dimensions,
compute SHA256 + perceptual hash, drop exact & near duplicates, emit WebP
thumbnail (<=420px) and full (<=1100px) files preserving the whole frame.
Resumable via data/cache/media_done.json. No generative redraw.

Run: python -m pipeline.media [--limit N] [--offline]
"""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path

from . import config, inat
from .http import Client
from .licensing.rules import classify_photo_license
from .validation import quality

COLLECTION = config.CACHE / "collection.json"
DONE = config.CACHE / "media_done.json"
OUT = config.DERIVED / "media.jsonl"
FULL_DIR = config.APP_ASSETS / "full"
THUMB_DIR = config.APP_ASSETS / "thumbs"


def load_done() -> set:
    if DONE.exists():
        return set(json.loads(DONE.read_text()))
    return set()


def save_done(done: set) -> None:
    DONE.write_text(json.dumps(sorted(done)))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()

    if not COLLECTION.exists():
        print("no collection checkpoint; run pipeline.collect first", file=sys.stderr)
        return 2
    cp = json.loads(COLLECTION.read_text(encoding="utf-8"))
    candidates = cp["candidates"]
    done = load_done()
    # near-duplicate phash registry
    phashes: list[str] = []
    sha_registry: set[str] = set()
    if OUT.exists():
        for line in OUT.read_text(encoding="utf-8").splitlines():
            try:
                rec = json.loads(line)
                phashes.append(rec["phash"])
                sha_registry.add(rec["integrity"]["sha256_original"])
            except Exception:
                pass

    client = Client(offline=args.offline)
    out_f = OUT.open("a", encoding="utf-8")
    kept = skipped = errors = 0
    for cand in candidates:
        if args.limit and kept >= args.limit:
            break
        pid = cand["photo_id"]
        if pid in done:
            continue
        decision = classify_photo_license(cand["license_code"], cand["attribution"])
        if not decision.allowed:
            skipped += 1
            continue
        large_url = inat.photo_size_url(pid, "large")
        try:
            raw = client.download_bytes(large_url)
        except Exception as e:
            print(f"  [dl-error] photo {pid}: {e}", file=sys.stderr)
            errors += 1
            done.add(pid)
            continue
        im = quality.decode(raw)
        if im is None:
            skipped += 1
            done.add(pid)
            continue
        if not quality.dimension_ok(im):
            skipped += 1
            done.add(pid)
            continue
        sha = quality.sha256_bytes(raw)
        if sha in sha_registry:
            skipped += 1
            done.add(pid)
            continue
        ph = quality.phash(im)
        if quality.is_near_duplicate(ph, phashes) is not None:
            skipped += 1
            done.add(pid)
            continue

        full_b = quality.to_webp_bytes(im, config.FULL_LONG_SIDE, config.WEBP_FULL_Q)
        thumb_b = quality.to_webp_bytes(im, config.THUMB_LONG_SIDE, config.WEBP_THUMB_Q)
        full_rel = f"assets/full/med_{pid}.webp"
        thumb_rel = f"assets/thumbs/med_{pid}.webp"
        (FULL_DIR / f"med_{pid}.webp").write_bytes(full_b)
        (THUMB_DIR / f"med_{pid}.webp").write_bytes(thumb_b)

        rec = {
            "media_id": f"med:{pid}",
            "kind": "specimen" if cand.get("observed_captive") else "observation",
            "source": "inaturalist",
            "source_record_id": str(cand["obs_id"]),
            "source_photo_id": str(pid),
            "source_original_url": inat.photo_size_url(pid, "original"),
            "source_page_url": cand["obs_url"],
            "license": decision.to_dict(),
            "attribution": {"required": decision.attribution_required,
                            "creator": (cand.get("attribution") or ""),
                            "credit_text": (cand.get("attribution") or "")},
            "taxon_id": f"inat:{cand['taxon_id']}",
            "order": cand["order"],
            "species": cand["species"],
            "identification_confidence": "research_grade",
            "integrity": {"sha256_original": sha, "bytes_original": len(raw)},
            "image": {"width": im.size[0], "height": im.size[1],
                      "format_original": "jpeg", "format_derived": "webp"},
            "files": {"thumb_webp": thumb_rel, "full_webp": full_rel,
                      "thumb_sha256": quality.sha256_bytes(thumb_b),
                      "full_sha256": quality.sha256_bytes(full_b)},
            "phash": ph,
            "processing_log": [f"fetched large.jpg ({len(raw)}B, {im.size[0]}x{im.size[1]})",
                               f"webp full<=1100 q84 ({len(full_b)}B)",
                               f"webp thumb<=420 q78 ({len(thumb_b)}B)"],
        }
        out_f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        out_f.flush()
        phashes.append(ph)
        sha_registry.add(sha)
        done.add(pid)
        kept += 1
        if kept % 20 == 0:
            save_done(done)
            print(f"  processed {kept} (skipped={skipped} errors={errors})", flush=True)

    save_done(done)
    out_f.close()
    print(f"\n== media stage == kept={kept} skipped={skipped} errors={errors} total_done={len(done)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
