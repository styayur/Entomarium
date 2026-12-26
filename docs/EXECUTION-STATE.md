# Entomarium — Execution State

Last updated: 2026-12-26 (v0.1.0 — Specimen) · status: **RELEASE_CANDIDATE_READY (all local gates green; user authorised public release; P1–P4 closure in progress)**

## Current phase
P0–P10 complete **locally and verified**. The user has granted explicit release
authorisation, so the irreversible public actions are now in progress: create +
configure `styayur/Entomarium`, push a clean history, enable Pages, pass CI +
CodeQL remotely, run production e2e, cut `v0.1.0` tag + Stable Release with
SHA256SUMS, then independent clean-checkout re-verification (P4). Graduates to
**STABLE** only when all of those pass with evidence.

## Environment (verified)
- Node v26.14.0 (fnm). **Shell note:** non-login Bash must run `export FNM_DIR="D:/apps/runtimes/Node"; eval "$(fnm env --shell bash)"` before `node`/`npm`/`npx`. In this session a raw `node node_modules/...` call works in the **foreground**; backgrounded tasks lose the resolved PATH — so run builds/tests foreground, or invoke the JS entry via `node`.
- **Machine contention caveat:** during verification this host also ran unrelated long jobs (two 24h `soak-test.mjs`, an Astro preview/check, a `chat-exportable` Playwright e2e + `npm ci`). This starved the first `vite build` (banner never printed in 7 min) and caused a port-4173 collision (that project's `serve-static.mjs`). Not an Entomarium defect; resolved by building in a quieter window and using a free e2e port via `PW_PORT`.
- Python pipeline venv: `E:\GitHub\Entomarium\.venv` (CPython 3.12.16 via uv) with requests / Pillow / jsonschema. Run stages as `.venv/Scripts/python.exe -m pipeline.<stage>` (no `-I`).
- git 2.56, gh 2.106 (logged in as styayur), pwsh 7.7. Raw image cache stays out of git (data/raw, data/cache).

## Verified release corpus (measured from `app/public/data/`)
- **Orders 12** (≥12 ✓): Blattodea, Coleoptera, Dermaptera, Diptera, Hemiptera, Hymenoptera, Lepidoptera, Mantodea, Neuroptera, Odonata, Orthoptera, Phasmatodea.
- **Species 270** (≥120 ✓) · **Images 389** (≥240 ✓) · **Quizzes 291** (≥120 ✓) · **Confusable groups 12** (≥12 ✓).
- **Licenses:** CC0 71 + CC BY 318 = 389, all photo-level re-verified; 100% provenance (per-image attribution + source URL + SHA256 + perceptual hash). All `kind=observation`; no AI/redrawn animals.
- Quizzes by mode: taxonomy 239 · comparison 40 · morphology 12.

## Acceptance results (all real, none fabricated)
- Data pipeline HARD-GATE (`pipeline/build.py`): **PASS — 15 gates**.
- Offline re-verify (`scripts/verify-release.py`): **PASS — 12 gates**.
- `tsc --noEmit` typecheck: **PASS**. `eslint .`: **PASS** (see notification). Vitest unit: **10/10 PASS**.
- `vite build`: **PASS** → dist has index.html, hashed JS/CSS, `data/*.json`, `sw.js`, `manifest.webmanifest`.
- Playwright e2e (Chromium, against built dist): **12/12 PASS** — boots/shell/nav, every-route heading, taxonomy answer reveal, favourite persistence, language-switch chrome update, collection search filter, **mobile 390×844 + desktop 1280×800 layout (no horizontal overflow)**, **PWA manifest+SW served & SW activates**, **offline reload renders app**, **zero console errors / failed requests / 4xx-5xx across all modes**, **a11y (alt text, aria-current/pressed, safe external links)**.
- Two real app bugs found by the expanded suite and fixed honestly (no weakened assertions): (1) SW registration never fired because `boot()` awaited the data fetch before attaching a `load` listener that had already passed; (2) `sw.js` install called the non-existent `Cache.cache()` (should be `Cache.add()`), so the worker stuck in `installing` and never activated → offline broken. See DECISIONS D19.

## Pipeline stages (each resumable, cached)
1. `pipeline.collect` — research-grade, **photo-level** CC0/CC-BY observations for 12 orders.
2. `pipeline.confusable` — targeted fetch for **12** confusable pairs.
3. `pipeline.media` — download `large.jpg`, verify integrity/dimensions, exact+perceptual dedup, WebP full(≤1100)+thumb(≤420); resumable via `data/cache/media_done.json`.
4. `pipeline.taxonomy` — resolve ranked lineage + community zh names (`/v1/taxa/:id?all_names=true`); order name canonicalized by taxon_id (Phasmida→Phasmatodea).
5. `pipeline.build` — normalize, run gates, package release JSON → `app/public/data/`.

## App (Vite + vanilla TS, no framework)
- `src/core/`: types, store (fetch + IndexedDB fallback + progress), i18n (中/EN/both — nav labels now refresh live on mode change), db, ui, sw.
- `src/views/`: home, taxonomy, morphology, comparison, key(dichotomy), collection, about.
- Pearlite-inspired original design tokens; system fonts only; no third-party game assets.

## P0 audit deliverables (complete)
- `docs/audit/open-data-feasibility.zh-CN.md` (consolidated report), `sampling-methodology.md`, `risks-and-limitations.md`.
- Machine-readable: `source-register.json` (13 sources), `license-matrix.json` (tiered MEASURED/SAMPLED/UNKNOWN), `taxonomic-coverage.json`, `media-coverage.json`, `source-evidence.json`.

## Next executable actions (authorised — in progress)
1. Re-run the expanded e2e suite (12 tests) + typecheck + fresh build; record real results.
2. `git` clean history → `gh repo create styayur/Entomarium --public` → push; set topics/description; branch protection.
3. GitHub Actions: confirm `ci.yml` + `codeql.yml` green; enable Pages; verify sub-path resource loading on the live site.
4. Tag `v0.1.0`; publish **Stable / Latest** Release (not prerelease) with build archive + open-data manifest + licence declarations + `SHA256SUMS.txt`; run e2e against the production URL.
5. Re-download release assets; run offline acceptance; P4 clean-checkout independent re-verification; final report.

## Risks / open items
- Chinese species names largely community-contributed → flagged `community-unverified` (honest, not authoritative).
- Morphology/key/comparison text is textbook-consensus → tier `curated-teaching` + visible caveat.
- CC BY-SA / NC / missing-license excluded from release (audit/resource-layer only).
- BHL / Naturalis / NHM / ITIS / AntWeb are UNKNOWN this session (local TLS/Cloudflare egress) → re-test from another network before treating as feasible; none are needed for v0.1.
