# Entomarium verification exceptions

See the [cycle report](ENTOMOGENESIS-FINAL-REPORT.zh-CN.md) for the current status. Both original v0.2 production performance runs exceeded the 2.5 second LCP threshold in one sample each. A local replay of the downloaded archive cannot establish historical network performance.

## Archived v0.1.0 log

Nothing hard-blocks the release. Items graded by impact. **Status reflects this session's verification.**

## Release authorisation executed — closure COMPLETE (STABLE_RELEASED)
- **A1 — Create `styayur/Entomarium` repo, push, configure Pages, cut the `v0.1.0` tag/Release.**
  These irreversible public actions were **explicitly authorised** and have now been executed in
  full: repo pushed with a clean history, Pages live, `v0.1.0` tag + **Stable/Latest** Release with
  SHA256SUMS published, CI + CodeQL green at `6d52321`, production e2e **12/12**, all five public
  assets re-downloaded (sha256 OK) + offline acceptance **40/40**, and a clean-checkout re-clone of
  the tag independently re-verified (data gates + build + e2e **12/12**). Status: **STABLE_RELEASED**.
  → See `docs/RELEASE-VERIFICATION.zh-CN.md` for the full commit-bound evidence chain.

## Resolved this session
- **B1 — Playwright e2e**: **RESOLVED.** Chromium installed; e2e runs against the built `dist/`.
  Root causes fixed honestly (no weakened assertions):
  - The Playwright `webServer` was re-running a ~4-min `vite build` near its timeout → switched to
    **pre-build then reuse** a preview (`reuseExistingServer` + `PW_PORT`, non-CI).
  - **Port 4173 collision**: an *unrelated* project (`chat-exportable`'s `serve-static.mjs`) holds 4173,
    so `--strictPort` refused to bind and the probe hit their 404 → run e2e on a **free port** (`PW_PORT`).
  - A **real app bug** surfaced: language switch updated `aria-pressed` and the view body but not the
    frozen nav chrome → fixed `render()` to refresh nav labels (see DECISIONS D18).
  - The expanded suite then surfaced a **second, deeper bug**: the service worker never activated.
    Two causes, both fixed honestly — (a) `boot()` awaited the data fetch before attaching a `load`
    listener that had already fired, so `registerSW()` never ran; (b) `sw.js` install called the
    non-existent `Cache.cache()` (correct API is `Cache.add()`), leaving the worker stuck in
    `installing` and offline broken. → see DECISIONS D19. Suite now **12/12 PASS**.
- **Machine contention (environmental)**: this host concurrently ran two 24h soak tests, an Astro
  preview/check and a `chat-exportable` e2e — that starved the first `vite build` (no banner in 7 min).
  Not an Entomarium fault; resolved by building in a quieter window. If re-verifying under load, expect
  slower builds; do **not** kill unrelated processes.
- **B2 — Secondary-source audit**: **COMPLETE.** `docs/audit/` holds the consolidated zh-CN report +
  methodology + risks; `source-register.json` (13 sources) and tiered `license-matrix.json`.

## Data-quality (accepted, disclosed — not fabricated)
- **C1 — Chinese common names community-contributed**, ~40% species coverage → flagged `community-unverified`; scientific name is the authoritative fallback.
- **C2 — Morphology/key/comparison text is textbook-consensus**, not per-specimen expert review → tier `curated-teaching` + visible caveat.
- **C3 — Order-level is the strongest safe assertion** from a single photo; family is browse metadata only, not quizzed as species/family from one image.

## UNKNOWN data sources (not needed for v0.1)
- Smithsonian (DEMO_KEY 429), BHL / Naturalis / ITIS (local TLS handshake failure), NHM London / AntWeb (Cloudflare challenge) → recorded **unverified**, deliberately **not** guessed. Re-test from another network only if a future version needs them; iNaturalist alone satisfies every v0.1 gate.

## Not a blocker
- Species target 300 / images 900 are *stretch* goals; v0.1 lands above all minimum gates (≥12 orders, ≥120 species, ≥240 images, ≥120 quizzes, ≥12 confusable groups) with real margin.
