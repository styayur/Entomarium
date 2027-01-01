# Entomarium verification exceptions

## Scientia v0.20.0

Three scientific checks remained unmet at release. The key returned one correct historical order answer out of 160 cases. It gave no family answers across 49 independent cases, leaving family precision undefined. The exceptions apply only to v0.20.0. See the [study](audit/scientia/prospective/report.zh-CN.md) and [thresholds](audit/scientia/prospective/gates.json).

## Entomogenesis v0.6.0

The [cycle report](ENTOMOGENESIS-FINAL-REPORT.zh-CN.md) documents the accepted performance exception. Both original v0.2 production performance runs exceeded the 2.5 second LCP threshold in one sample each. A local replay of the downloaded archive cannot establish historical network performance.

## Archived v0.1.0 log

The first release had no outstanding blockers. The items below describe conditions at publication.

### Release outcome (STABLE_RELEASED)
- **A1 — Publication.** The owner authorised a clean repository, Pages deployment and v0.1.0 release. CI and CodeQL passed at `6d52321`. All 12 production browser tests passed. The stable release was marked Latest at publication. All five assets were downloaded again and the checksums verified, with 40 of 40 offline acceptance checks passing. A fresh checkout of the tag passed the data checks, build and all 12 browser tests. See the [verification report](RELEASE-VERIFICATION.zh-CN.md).

### Resolved before publication
- **B1 — Playwright e2e**: **RESOLVED.** Chromium installed; e2e runs against the built `dist/`.
  The fixes preserved the original assertions.
  - The Playwright `webServer` was re-running a ~4-min `vite build` near its timeout → switched to
    **pre-build then reuse** a preview (`reuseExistingServer` + `PW_PORT`, non-CI).
  - **Port 4173 collision**: an unrelated server occupied 4173,
    so `--strictPort` refused to bind and the probe hit their 404 → run e2e on a **free port** (`PW_PORT`).
  - A **real app bug** surfaced: language switch updated `aria-pressed` and the view body but not the
    frozen nav chrome → fixed `render()` to refresh nav labels (see DECISIONS D18).
  - The expanded suite then surfaced a **second, deeper bug**: the service worker never activated.
    Two causes, both fixed honestly — (a) `boot()` awaited the data fetch before attaching a `load`
    listener that had already fired, so `registerSW()` never ran; (b) `sw.js` install called the
    non-existent `Cache.cache()` (correct API is `Cache.add()`), leaving the worker stuck in
    `installing` and offline broken. → see DECISIONS D19. Suite now **12/12 PASS**.
- **Machine contention (environmental)**: The first `vite build` showed no banner for seven minutes under heavy load. It completed when repeated during a quieter period.
- **B2 — Secondary-source audit**: **COMPLETE.** `docs/audit/` holds the consolidated zh-CN report +
  methodology + risks; `source-register.json` (13 sources) and tiered `license-matrix.json`.

### Known data limitations
- **C1 — Chinese common names community-contributed**, ~40% species coverage → flagged `community-unverified`; scientific name is the authoritative fallback.
- **C2 — Morphology/key/comparison text is textbook-consensus**, not per-specimen expert review → tier `curated-teaching` + visible caveat.
- **C3 — Order-level is the strongest safe assertion** from a single photo; family is browse metadata only, not quizzed as species/family from one image.

### Unverified data sources (not needed for v0.1)
- Smithsonian (DEMO_KEY 429), BHL / Naturalis / ITIS (local TLS handshake failure), NHM London / AntWeb (Cloudflare challenge) → recorded **unverified**, deliberately **not** guessed. Re-test from another network only if a future version needs them; iNaturalist alone satisfies every v0.1 gate.

### Stretch goals
- Species target 300 / images 900 are *stretch* goals; v0.1 lands above all minimum gates (≥12 orders, ≥120 species, ≥240 images, ≥120 quizzes, ≥12 confusable groups) with real margin.
