# Acceptance matrix

| Scope | Reproduction | Blocking failure |
|---|---|---|
| Graph and exchange | python -I -S -B scripts/verify-open.py and python -m pipeline.contributions audit | stale graph, credits, stale or missing projections, unreviewed corpus change |
| Frozen input | python -m pipeline.build and git diff | changed outputs, licence conflict, missing evidence, any failed gate |
| Committed public corpus | python scripts/verify-release.py and python scripts/acceptance.py | invalid bytes, counts, credits, split, provenance or schema |
| Negative tests | python -m unittest discover -s tests | unsupported ranks, duplicated answers, orphan hotspots, changed pixels or claims accepted |
| App | npm ci, npm run typecheck, npm run lint, npm run test:unit, npm run build | any nonzero result |
| Browser | npx playwright install chromium firefox webkit, npm run test:e2e | failure of any applicable desktop, phone, deep-link, offline, interaction or accessibility check |
| Laboratory | node measure.mjs URL report.json inside app | report LCP over 2500 ms, CLS over 0.1, interaction over 200 ms separately from field INP |
| Review and publication | automated evidence review, PR CI and CodeQL, merged revision, tag and archive checks | missing or mismatched evidence |
| Live | verify deployed SHA, anonymous browser checks of changed flows with PW_BASE_URL and release checksums | any unverified release surface |

The owner accepted the historical v0.2 public LCP exception. Human and external specialist signatures are optional for software release. Claims retain their evidence grades and scope. Track unpatched non-blocking advisories separately. Ignore cache directories outside the release.

The preserved v0.1.0 floors are 12 canonical orders, 120 species, 240 images, 120 questions and 12 confusion groups. Growth targets remain in [the roadmap](ROADMAP.zh-CN.md). The active [construction report](CONSTRUCTION-REPORT.zh-CN.md) records results separately from these criteria. Browser timings are three fresh Chromium profiles at 1280 × 800 without simulated throttling. Search measures input to two animation frames. Event Timing is a small-sample proxy. Transfer sizes exclude background worker requests. Browser-reported heap can be privacy-rounded. Cache bytes count stored response bodies.
