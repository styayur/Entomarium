# Acceptance matrix

## Scientia 0.20.0

The [scientific evaluation](audit/scientia/prospective/report.zh-CN.md) records three exceptions for this release alone. The key answered one of the 160 historical cases correctly at order level against a target of six. It gave no family answers on the 49 independent cases. This falls short of two correct family answers and leaves family precision undefined against a 90% target. Preserve the [original results and thresholds](audit/scientia/prospective/gates.json) when [replaying the study](audit/scientia/prospective/REPLAY.zh-CN.md).

The [CI workflow](../.github/workflows/ci.yml) checks frozen inputs and builds before publication. A successful workflow run does not establish identification accuracy. See [Contributing](../CONTRIBUTING.md#reproduce-and-verify) for local setup and command order.

## Naturalis 0.15.0

The owner authorizes AI scientific review and an independent AI code review in an isolated context. Human entomologist certification is optional and has not been obtained. The [review record](audit/naturalis/rc-review.json) binds the frozen dataset to evidence files. It cannot replace a successful CI run, create a GitHub approval or certify production.

| Gate | Required evidence |
|---|---|
| G1 | `python -I -S -B scripts/naturalis-audit.py --release` checks at least 1,000 aligned species with visible material, 3,000 eligible photos with a visible subject and species-level source identification and 350 sourced terms. Check attribution, original and derivative digests, aliases, provenance changes, privacy, depth gains and resolved holds. |
| G2 | Independent AI visual and semantic reports, documented conflict decisions and all cases of both frozen benchmark sets. Preserve unsuccessful cases. Check leakage, refusals, explanations, limitations and corrections. |
| G3 | All verification commands below, full unit and integration suites, retry and interruption tests, npm and Python audits, CodeQL, three engines, real-scale measurements, offline reload and a v0.9.0 state upgrade. |
| G4 | Desktop and mobile viewports, focus and keyboard, contrast, names and alt text, browser journeys and screenshots. Record actual equipment. When devices or speech output are unavailable, document executable substitutes and retain untested status. |
| G5 | Two independent builds for one revision and matching archives including inventory checks. Verify the extracted exchange offline. Anonymous public downloads are checked again after publication. |
| G6 | An independent context checks the PR changes and retests fixes. Resolve blockers and bind review to the reviewed revision. Observe all GitHub protection rules. |
| G7 | After merge, require green main CI and CodeQL before Pages. Compare deployed and packaged data, run production paths, then tag that commit and publish bilingual notes and checksums as Latest. Verify tag, release, anonymous downloads, site, offline use and upgrade independently. |

CI runs `scripts/naturalis-release.py` and the `--release` audit only for 0.15.0 builds. The standard Naturalis audit remains part of daily regression checks. The post-merge workflow is authoritative for G7. The status of the checkout before a release cannot attest to future downloads.

## Daily regression checks

| Scope | Reproduction | Blocking failure |
|---|---|---|
| Graph and exchange | python -I -S -B scripts/verify-open.py and python -m pipeline.contributions audit | stale graph, credits, stale or missing projections, unreviewed corpus change |
| Frozen input | python -m pipeline.build, python scripts/gen-notices.py and git diff | changed outputs, licence conflict, missing evidence, any failed gate |
| Committed public corpus | python scripts/verify-release.py and python scripts/acceptance.py | invalid bytes, counts, credits, split, provenance or schema |
| Negative tests | python -m unittest discover -s tests | unsupported ranks, duplicated answers, orphan hotspots, changed pixels or claims accepted |
| Identification inputs | From app after npm ci, run node ../scripts/identification-benchmark.mjs and node ../scripts/scientia-check.mjs | unexpected split, missing evidence or changed frozen inputs |
| App | npm ci, npm run typecheck, npm run lint, npm run test:unit, npm run build | any nonzero result |
| Browser | npx playwright install chromium firefox webkit, npm run test:e2e | failure of any applicable desktop, phone, deep-link, offline, interaction or accessibility check |
| Laboratory | node measure.mjs URL report.json inside app | report LCP over 2500 ms, CLS over 0.1, interaction over 200 ms separately from field INP |
| Review and publication | automated evidence review, PR CI and CodeQL, merged revision, tag and archive checks | missing or mismatched evidence |
| Live | verify deployed SHA, anonymous browser checks of changed flows with PW_BASE_URL and release checksums | any unverified release surface |

The owner accepted the historical v0.2 public LCP exception. Human and external specialist signatures are optional for software release. Claims retain their evidence grades and scope. Track unpatched non-blocking advisories separately. Ignore cache directories outside the release.

The preserved v0.1.0 floors are 12 canonical orders, 120 species, 240 images, 120 questions and 12 confusion groups. Growth targets remain in [the roadmap](ROADMAP.zh-CN.md). The historical [construction report](CONSTRUCTION-REPORT.zh-CN.md) records results separately from these criteria. Browser timings are three fresh Chromium profiles at 1280 × 800 without simulated throttling. Search measures input to two animation frames. Event Timing is a small-sample proxy. Transfer sizes exclude background worker requests. Browser-reported heap can be privacy-rounded. Cache bytes count stored response bodies.
