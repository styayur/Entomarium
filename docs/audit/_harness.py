"""Shared HTTP helper for the P0 secondary-source feasibility audit.

Every call is logged to docs/audit/evidence/raw-calls.jsonl with:
source, endpoint, params, http_status, observed_at (UTC ISO), latency,
raw body path, and a short verbatim snippet.
"""
import json
import os
import time
import datetime
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # repo root
EV = os.path.join(ROOT, "docs", "audit", "evidence")
RAWLOG = os.path.join(EV, "raw-calls.jsonl")
os.makedirs(EV, exist_ok=True)

UA = {
    "User-Agent": "Entomarium/0.1 audit (https://github.com/styayur)",
    "Accept": "application/json",
}


def log_call(rec):
    with open(RAWLOG, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(rec, ensure_ascii=False) + "\n")


def get(source, name, url, params=None, headers=None, timeout=45, save_body=True):
    """GET url, log the outcome, return dict with status/body/snippet."""
    h = dict(UA)
    if headers:
        h.update(headers)
    started = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    t0 = time.time()
    out = {
        "source": source,
        "probe": name,
        "endpoint": url,
        "params": params or {},
        "observed_at": started,
    }
    try:
        r = requests.get(url, params=params, headers=h, timeout=timeout)
        out["http_status"] = r.status_code
        out["latency_ms"] = int((time.time() - t0) * 1000)
        out["resp_headers"] = {
            k: v for k, v in r.headers.items()
            if k.lower() in ("content-type", "x-rate-limit-remaining", "retry-after",
                             "x-ratelimit-limit", "x-ratelimit-remaining", "server")
        }
        text = r.text
        out["body_bytes"] = len(r.content)
        if save_body:
            fn = os.path.join(EV, f"{source}__{name}.resp")
            with open(fn, "w", encoding="utf-8", errors="replace") as fh:
                fh.write(text[:4_000_000])
            out["body_path"] = os.path.relpath(fn, ROOT).replace("\\", "/")
        out["snippet"] = text[:600].replace("\n", " ")
        try:
            out["json"] = r.json()
        except Exception:
            out["json"] = None
    except Exception as exc:  # network-level failure is itself a finding
        out["http_status"] = "ERROR"
        out["error"] = f"{type(exc).__name__}: {exc}"[:400]
        out["latency_ms"] = int((time.time() - t0) * 1000)
        out["snippet"] = out["error"]
    log_call({k: v for k, v in out.items() if k not in ("json",)})
    time.sleep(1.2)  # polite inter-call delay
    return out


def result(out, path, default=None):
    """Dig into parsed JSON via '/'-separated keys/list index."""
    cur = out.get("json")
    if cur is None:
        return default
    for part in path.split("/"):
        if cur is None:
            return default
        if part == "":
            continue
        if isinstance(cur, list):
            try:
                cur = cur[int(part)]
            except Exception:
                return default
        elif isinstance(cur, dict):
            cur = cur.get(part, default)
        else:
            return default
    return cur
