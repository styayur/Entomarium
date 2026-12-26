"""Media validation: integrity, dimension gates, exact + perceptual dedup (spec 4.5).

No generative AI redraw. Images are validated and compressed to WebP only.
"""
from __future__ import annotations
import hashlib
import io
from typing import Optional

from PIL import Image, UnidentifiedImageError

from .. import config


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def decode(b: bytes) -> Optional[Image.Image]:
    try:
        im = Image.open(io.BytesIO(b))
        im.load()
        return im
    except (UnidentifiedImageError, OSError, Exception):
        return None


def dimension_ok(im: Image.Image) -> bool:
    w, h = im.size
    long_side, short_side = max(w, h), min(w, h)
    return long_side >= config.MIN_LONG_SIDE and short_side >= config.MIN_SHORT_SIDE


def to_webp_bytes(im: Image.Image, long_side: int, quality: int) -> bytes:
    """Downscale longest side to long_side (no upscaling), flatten to RGB, encode WebP.
    Preserves full frame — never crops off antennae/wings/legs (scientific detail).
    """
    w, h = im.size
    scale = min(1.0, long_side / max(w, h))
    if scale < 1.0:
        im = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    if im.mode in ("RGBA", "P", "LA"):
        im = im.convert("RGB")
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def phash(im: Image.Image, hash_size: int = 8, highfreq: int = 4) -> str:
    """dHash-free average-hash on 8x8 DCT-like reduction -> 64-bit, 16 hex chars.

    Simple and dependency-free (no scipy); adequate for near-duplicate screening.
    """
    g = im.convert("L").resize((hash_size * 4, hash_size * 4), Image.LANCZOS)
    import math
    px = g.load()
    N = hash_size * 4
    # average of low frequencies via box-downsample to hash_size x hash_size
    block = N // hash_size
    vals = []
    for by in range(hash_size):
        for bx in range(hash_size):
            s = 0.0
            for y in range(by * block, by * block + block):
                for x in range(bx * block, bx * block + block):
                    s += px[x, y]
            vals.append(s / (block * block))
    mean = sum(vals) / len(vals)
    bits = 0
    for i, v in enumerate(vals):
        if v > mean:
            bits |= (1 << i)
    return f"{bits:016x}"


def hamming(a: str, b: str) -> int:
    try:
        return bin(int(a, 16) ^ int(b, 16)).count("1")
    except ValueError:
        return 64


def is_near_duplicate(new: str, existing: list[str], threshold: int = config.PHASH_MAX_DIST) -> Optional[str]:
    for h in existing:
        if hamming(new, h) <= threshold:
            return h
    return None
