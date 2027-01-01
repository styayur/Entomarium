# Entomarium release records

## Scientia v0.20.0

Read the [release notes](../CHANGELOG.md), [scientific study](audit/scientia/prospective/report.zh-CN.md) and [three unmet criteria](audit/scientia/prospective/gates.json) together. The exceptions apply only to v0.20.0. Earlier release records below retain their original measurements and decisions.

## Phylogeny v0.9.0

[Version scope and evidence](PHYLOGENY.zh-CN.md) · [Published releases](https://github.com/styayur/Entomarium/releases). Main CI tests the Pages artifact and checks public production before tagging a release merge.

## Entomogenesis · CLOSED_WITH_ACCEPTED_EXCEPTION

The owner accepted only the historical v0.2 public LCP exception. Both failed measurements remain archived.

The [final construction report](ENTOMOGENESIS-FINAL-REPORT.zh-CN.md) records the tagged releases, measurements, historical performance exception and scope limits. The [construction log](CONSTRUCTION-REPORT.zh-CN.md) preserves the earlier checkpoints.

## Archived Specimen record

The environment and timings below describe v0.1.0. For current setup instructions, see the [project guide](../README.md).

### Entomarium — Execution State

Record dated 2026-12-26 (v0.1.0 — Specimen) · status: **STABLE_RELEASED (formally released + production-deployed + clean-checkout independent re-verification all green)**

### Release status at publication
P0–P10 complete, **released and independently re-verified**. The user's release
authorisation was executed in full: `styayur/Entomarium` created + configured with
a clean history, Pages enabled, CI (Data · App · E2E · Deploy) **green** and CodeQL
(Python + JS/TS) **green** at `6d52321`; production site live at
https://styayur.github.io/Entomarium/ with **12/12 production e2e PASS**; tag
`v0.1.0` cut and **Stable / Latest** Release published (not prerelease) with build
archive + open-data + licences + `SHA256SUMS.txt`; all five public assets re-downloaded,
`sha256sum -c` OK, offline acceptance **40/40 PASS**; and a **clean-checkout re-clone of
the tag** re-ran every data gate + build + **12/12 e2e** independently of the build machine.
Final status: **STABLE_RELEASED** — see `docs/RELEASE-VERIFICATION.zh-CN.md`.

### Environment (verified)
- Node v26.14.0 (fnm). In the non-login Bash shell used for this run, `FNM_DIR` had to point to the local fnm installation before running `eval "$(fnm env --shell bash)"`. Background jobs lost the resolved PATH, so the build and tests ran in the foreground.
- The first `vite build` stalled for seven minutes before printing its banner. Other jobs on the same host were competing for resources and another server occupied port 4173. The build ran during a quieter period, with `PW_PORT` set to a free port for browser tests.
- The pipeline used `.venv` in the repository root (CPython 3.12.16 via uv, with requests, Pillow and jsonschema). Stages ran as `.venv/Scripts/python.exe -m pipeline.<stage>` without `-I`.
- git 2.56, gh 2.106 (logged in as styayur), pwsh 7.7. Raw image cache stays out of git (data/raw, data/cache).

### Verified release corpus (measured from `app/public/data/`)
- **Orders 12** (≥12 ✓): Blattodea, Coleoptera, Dermaptera, Diptera, Hemiptera, Hymenoptera, Lepidoptera, Mantodea, Neuroptera, Odonata, Orthoptera, Phasmatodea.
- **Species 270** (≥120 ✓) · **Images 389** (≥240 ✓) · **Quizzes 291** (≥120 ✓) · **Confusable groups 12** (≥12 ✓).
- **Licenses:** CC0 71 + CC BY 318 = 389, all photo-level re-verified; 100% provenance (per-image attribution + source URL + SHA256 + perceptual hash). All `kind=observation`; no AI/redrawn animals.
- Quizzes by mode: taxonomy 239 · comparison 40 · morphology 12.

### Acceptance results
- Data pipeline HARD-GATE (`pipeline/build.py`): **PASS — 15 gates**.
- Offline re-verify (`scripts/verify-release.py`): **PASS — 12 gates**.
- `tsc --noEmit` typecheck: **PASS**. `eslint .`: **PASS** (see notification). Vitest unit: **10/10 PASS**.
- `vite build`: **PASS** → dist has index.html, hashed JS/CSS, `data/*.json`, `sw.js`, `manifest.webmanifest`.
- Playwright e2e (Chromium, against built dist): **12/12 PASS** — boots/shell/nav, every-route heading, taxonomy answer reveal, favourite persistence, language-switch chrome update, collection search filter, **mobile 390×844 + desktop 1280×800 layout (no horizontal overflow)**, **PWA manifest+SW served & SW activates**, **offline reload renders app**, **zero console errors / failed requests / 4xx-5xx across all modes**, **a11y (alt text, aria-current/pressed, safe external links)**.
- Two real app bugs found by the expanded suite and fixed honestly (no weakened assertions): (1) SW registration never fired because `boot()` awaited the data fetch before attaching a `load` listener that had already passed; (2) `sw.js` install called the non-existent `Cache.cache()` (should be `Cache.add()`), so the worker stuck in `installing` and never activated → offline broken. See DECISIONS D19.

### Pipeline stages (each resumable, cached)
1. `pipeline.collect` — research-grade, **photo-level** CC0/CC-BY observations for 12 orders.
2. `pipeline.confusable` — targeted fetch for **12** confusable pairs.
3. `pipeline.media` — download `large.jpg`, verify integrity/dimensions, exact+perceptual dedup, WebP full(≤1100)+thumb(≤420); resumable via `data/cache/media_done.json`.
4. `pipeline.taxonomy` — resolve ranked lineage + community zh names (`/v1/taxa/:id?all_names=true`); order name canonicalized by taxon_id (Phasmida→Phasmatodea).
5. `pipeline.build` — normalize, run gates, package release JSON → `app/public/data/`.

### App (Vite + vanilla TS, no framework)
- `src/core/`: types, store (fetch + IndexedDB fallback + progress), i18n (中/EN/both — nav labels now refresh live on mode change), db, ui, sw.
- `src/views/`: home, taxonomy, morphology, comparison, key(dichotomy), collection, about.
- Pearlite-inspired original design tokens; system fonts only; no third-party game assets.

### P0 audit deliverables (complete)
- `docs/audit/open-data-feasibility.zh-CN.md` (consolidated report), `sampling-methodology.md`, `risks-and-limitations.md`.
- Machine-readable: `source-register.json` (13 sources), `license-matrix.json` (tiered MEASURED/SAMPLED/UNKNOWN), `taxonomic-coverage.json`, `media-coverage.json`, `source-evidence.json`.

### Release outcomes (complete)
1. Expanded e2e suite (12 tests) + typecheck + fresh build re-run; real results recorded above.
2. Clean-history repo `styayur/Entomarium` pushed (HTTPS after SSH-over-443 proxy reset at
   46MB); topics + bilingual description set; branch protection (require PR, 0 approving
   reviews, `enforce_admins:false` for maintainer bypass, no force-push/delete); secrets/cache/
   temp/non-redistributable assets (`.resp`, raw, data/cache) excluded.
3. `ci.yml` + `codeql.yml` **green** remotely (run `51962968010`, headSha `6d52321`); Pages
   via Actions deployment (`build_type=workflow`); sub-path `/Entomarium/` resource loading
   verified on the live site (index.html, sw.js, manifest, data, hashed JS/CSS, favicon, sample
   webp all HTTP 200).
4. Tag `v0.1.0` (annotated → `6d52321`); **Stable / Latest** Release `Entomarium v0.1.0 — Specimen`
   (draft=false, prerelease=false) with dist + open-data + licenses + acceptance.json + SHA256SUMS;
   same 12-test suite run against the production URL → 12/12 PASS.
5. All five public assets re-downloaded; `sha256sum -c` OK; offline acceptance on re-downloaded
   corpus 40/40 PASS; clean-checkout re-clone of the tag re-verified (data gates + build +
   12/12 e2e); version consistency confirmed (Release/Tag/default-branch/CI/Pages all `0.1.0`/`6d52321`).
   Deliverables: `docs/RELEASE-VERIFICATION.zh-CN.md`, `docs/audit/acceptance-clean-checkout.json`,
   `docs/audit/acceptance-redownload.json`, `docs/audit/release-v0.1.0-SHA256SUMS.txt`.

### Risks / open items
- Chinese species names largely community-contributed → flagged `community-unverified` (honest, not authoritative).
- Morphology/key/comparison text is textbook-consensus → tier `curated-teaching` + visible caveat.
- CC BY-SA / NC / missing-license excluded from release (audit/resource-layer only).
- BHL / Naturalis / NHM / ITIS / AntWeb are UNKNOWN this session (local TLS/Cloudflare egress) → re-test from another network before treating as feasible; none are needed for v0.1.
