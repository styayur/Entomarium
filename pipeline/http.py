"""Cached, rate-limited HTTP client with exponential backoff (spec 4.2).

Provides: paging helpers, request timeout, retry with backoff, on-disk cache,
per-host minimum interval, and traceable logging. Never bypasses limits or ToS.
"""
from __future__ import annotations
import hashlib
import json
import time
import urllib.parse
from pathlib import Path
from typing import Any, Iterator, Optional

import requests

from . import config


class HttpError(RuntimeError):
    pass


class Client:
    def __init__(self, cache_dir: Path = config.CACHE, offline: bool = False):
        self.session = requests.Session()
        self.session.headers.update({"User-Agent": config.USER_AGENT,
                                      "Accept": "application/json"})
        self.cache_dir = cache_dir / "http"
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.offline = offline
        self._last: dict[str, float] = {}
        self.calls = 0
        self.cache_hits = 0

    def _cache_key(self, url: str, params: dict) -> Path:
        raw = url + "?" + urllib.parse.urlencode(sorted(params.items()))
        h = hashlib.sha1(raw.encode()).hexdigest()
        return self.cache_dir / f"{h}.json"

    def _throttle(self, url: str) -> None:
        host = urllib.parse.urlsplit(url).netloc
        last = self._last.get(host, 0.0)
        wait = config.MIN_INTERVAL - (time.time() - last)
        if wait > 0:
            time.sleep(wait)
        self._last[host] = time.time()

    def get_json(self, url: str, params: Optional[dict] = None,
                 cache: bool = True, use_cache_only: bool = False) -> dict[str, Any]:
        params = params or {}
        key = self._cache_key(url, params)
        if cache and key.exists():
            self.cache_hits += 1
            return json.loads(key.read_text(encoding="utf-8"))
        if self.offline or use_cache_only:
            raise HttpError(f"offline cache miss for {url}")

        last_exc = None
        for attempt in range(config.MAX_RETRIES):
            self._throttle(url)
            try:
                self.calls += 1
                r = self.session.get(url, params=params, timeout=config.REQUEST_TIMEOUT)
                if r.status_code == 200:
                    data = r.json()
                    if cache:
                        key.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
                    return data
                if r.status_code in (429, 500, 502, 503, 504):
                    retry_after = r.headers.get("Retry-After")
                    delay = float(retry_after) if retry_after else config.BACKOFF_BASE * (2 ** attempt)
                    time.sleep(min(delay, 30))
                    continue
                if r.status_code == 404:
                    raise HttpError(f"404 {url} :: {r.text[:120]}")
                # other 4xx -> not retryable
                raise HttpError(f"HTTP {r.status_code} {url} :: {r.text[:120]}")
            except (requests.ConnectionError, requests.Timeout) as e:
                last_exc = e
                time.sleep(config.BACKOFF_BASE * (2 ** attempt))
        raise HttpError(f"failed after retries: {url} ({last_exc})")

    def get_paged(self, url: str, params: dict, total_path: str = "total_results",
                  results_path: str = "results", page_size: int = 50,
                  max_pages: int = 100) -> Iterator[dict]:
        """Yield result items across pages; respects max_pages budget."""
        page = 1
        p = dict(params)
        p["per_page"] = page_size
        while page <= max_pages:
            p["page"] = page
            data = self.get_json(url, p)
            items = data.get(results_path, [])
            if not items:
                return
            for it in items:
                yield it
            total = data.get(total_path)
            if total is not None and page * page_size >= total:
                return
            page += 1

    def download_bytes(self, url: str, cache_subdir: str = "files",
                       timeout: int = 60) -> bytes:
        """Download binary asset with retry+backoff (not cached to disk here)."""
        last_exc = None
        for attempt in range(config.MAX_RETRIES):
            self._throttle(url)
            try:
                self.calls += 1
                r = self.session.get(url, timeout=timeout)
                if r.status_code == 200:
                    return r.content
                if r.status_code in (429, 500, 502, 503, 504):
                    time.sleep(config.BACKOFF_BASE * (2 ** attempt))
                    continue
                raise HttpError(f"HTTP {r.status_code} for {url}")
            except (requests.ConnectionError, requests.Timeout) as e:
                last_exc = e
                time.sleep(config.BACKOFF_BASE * (2 ** attempt))
        raise HttpError(f"download failed: {url} ({last_exc})")
