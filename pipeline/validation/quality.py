"""Bounded JPEG intake and metadata-free WebP derivatives."""
from __future__ import annotations

from dataclasses import dataclass
import hashlib

import imagecodecs
import numpy as np

from .. import config


@dataclass
class Image:
    pixels: np.ndarray
    format: str = "JPEG"

    @property
    def width(self):
        return self.pixels.shape[1]

    @property
    def height(self):
        return self.pixels.shape[0]

    @property
    def size(self):
        return self.width, self.height


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def decode(b: bytes) -> Image | None:
    if len(b) > 16_000_000 or not b.startswith(b'\xff\xd8') or not b.endswith(b'\xff\xd9'):
        return None
    try:
        info = imagecodecs.jpeg8_decode(b, _info=True)
        if max(info['shape']) > 4096 or info['num_components'] not in (1, 3):
            return None
        return Image(imagecodecs.jpeg8_decode(b, outcolorspace="RGB"))
    except (ValueError, RuntimeError, imagecodecs.Jpeg8Error):
        return None


def dimension_ok(im: Image) -> bool:
    return max(im.size) >= config.MIN_LONG_SIDE and min(im.size) >= config.MIN_SHORT_SIDE


def _reduce(data, length, axis):
    """Separable Lanczos-3, centre-aligned pixels, truncate at image boundaries.

    The historical intake rounded each tap to 22 fractional bits and rounded
    and clamped between passes. Keep that convention for byte-for-byte replay.
    """
    size = data.shape[axis]
    if size == length:
        return data
    scale = size / length
    radius = 3 * max(1., scale)
    center = (np.arange(length) + 0.5) * scale
    idx = np.floor(center - radius + 0.5).astype(int)[:, None] + np.arange(2 * int(np.ceil(radius)) + 1)
    distance = (idx + 0.5 - center[:, None]) / max(1., scale)
    valid = (idx >= 0) & (idx < size) & (distance >= -3) & (distance < 3)
    weights = np.where(valid, np.sinc(distance) * np.sinc(distance / 3.), 0.)
    weights = np.rint(weights / weights.sum(axis=1, keepdims=True) * (1 << 22)).astype(np.int32)
    src = np.moveaxis(data, axis, 0)
    out = np.empty((length, *src.shape[1:]), dtype=np.uint8)
    # Bound temporary storage even for very large reductions.
    for i, row in enumerate(weights):
        active = row != 0
        total = np.einsum("i,i...->...", row[active], src[idx[i, active]], dtype=np.int32)
        out[i] = np.clip((total + (1 << 21)) >> 22, 0, 255)
    return np.moveaxis(out, 0, axis)


def resize(data, width, height):
    if data.shape[0] - height > 2 * (data.shape[1] - width):
        return np.ascontiguousarray(_reduce(_reduce(data, height, 0), width, 1))
    return np.ascontiguousarray(_reduce(_reduce(data, width, 1), height, 0))


def luminance(rgb):
    return ((rgb.astype(np.int32) @ [19595, 38470, 7471] + 32768) >> 16).astype(np.uint8)


def to_webp_bytes(im: Image, long_side: int, quality: int) -> bytes:
    w, h = im.size
    scale = min(1., long_side / max(w, h))
    pixels = resize(im.pixels, max(1, round(w * scale)), max(1, round(h * scale)))
    return imagecodecs.webp_encode(pixels, level=quality, method=6, lossless=False)


def phash(im: Image, hash_size: int = 8, highfreq: int = 4) -> str:
    """Historical 64-bit average hash, row-major, least significant bit first."""
    size = hash_size * highfreq
    g = resize(luminance(im.pixels), size, size)
    values = g.reshape(hash_size, highfreq, hash_size, highfreq).mean(axis=(1, 3))
    bits = sum(1 << int(i) for i in np.flatnonzero(values > values.mean()))
    return f"{bits:016x}"


def hamming(a: str, b: str) -> int:
    try:
        return (int(a, 16) ^ int(b, 16)).bit_count()
    except ValueError:
        return 64


def is_near_duplicate(new: str, existing: list[str], threshold: int = config.PHASH_MAX_DIST) -> str | None:
    return next((h for h in existing if hamming(new, h) <= threshold), None)
