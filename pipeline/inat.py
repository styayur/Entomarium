"""iNaturalist adapter (spec 4.2). Primary source: real observation photos with
per-photo licensing, research-grade IDs and full taxonomic lineage.
"""
from __future__ import annotations
from typing import Iterator, Optional

from . import config
from .http import Client


JPEG_EXTENSIONS = ("jpg", "jpeg")


def photo_size_url(photo_id: int, size: str = "large", file_ext: str = "jpg") -> str:
    if file_ext not in JPEG_EXTENSIONS:
        raise ValueError(f"unsupported iNaturalist photo extension: {file_ext}")
    return f"{config.INAT_PHOTO_BASE}/{photo_id}/{size}.{file_ext}"


def photo_extension(photo_id: int, size: str, url: str) -> str:
    """Accept only the exact open-data URL for the stated photo and rendition."""
    for ext in JPEG_EXTENSIONS:
        if url == photo_size_url(photo_id, size, ext):
            return ext
    raise ValueError(f"photo reference mismatch for {photo_id}: unexpected host, rendition or ID")


def best_compliant_photo(obs: dict) -> Optional[dict]:
    """Return the highest-quality photo whose OWN license_code is release-allowed.

    Never trusts the observation-level `license_code`; checks each photo.
    """
    cands = []
    for p in obs.get("photos", []):
        if p.get("hidden") or p.get("flags"):
            continue
        code = (p.get("license_code") or "").lower()
        if code not in config.ALLOWED_RELEASE_LICENSES:
            continue
        dims = p.get("original_dimensions") or {}
        long_side = max(dims.get("width", 0), dims.get("height", 0))
        if long_side < config.MIN_LONG_SIDE:
            continue
        cands.append((long_side, p))
    if not cands:
        return None
    cands.sort(key=lambda t: t[0], reverse=True)
    return cands[0][1]


def discover_observations(client: Client, order_id: int,
                          pages: int = config.OBS_PAGES_PER_ORDER,
                          order_by: str = "quality_grade") -> Iterator[dict]:
    """Yield research-grade, photo-compliant observations for an order.

    Uses photo_license server-side as a coarse filter, but compliance is
    re-verified client-side via best_compliant_photo().
    """
    params = {
        "taxon_id": order_id,
        "quality_grade": "research",
        "has_photo": "true",
        "photo_license": "cc0,cc-by",
        "iconic_taxa": "Insecta",
        "order_by": order_by,
        "order": "desc",
    }
    for obs in client.get_paged(f"{config.INAT_BASE}/observations", params,
                                 page_size=config.OBS_PAGE_SIZE, max_pages=pages):
        yield obs


def resolve_taxon(client: Client, taxon_id: int) -> Optional[dict]:
    """Fetch full taxon record incl. ranked ancestors and multilingual names."""
    try:
        data = client.get_json(f"{config.INAT_BASE}/taxa/{taxon_id}",
                               params={"all_names": "true"})
        res = data.get("results", [])
        return res[0] if res else None
    except Exception:
        return None


def get_media_urls(photo: dict) -> tuple[str, str]:
    """(large_url, medium_url) for a photo; derived from its S3 id."""
    pid = photo["id"]
    return photo_size_url(pid, "large"), photo_size_url(pid, "medium")
