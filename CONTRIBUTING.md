# Contributing to Entomarium

The [Chinese submission and review guide](docs/CONTRIBUTIONS.zh-CN.md) includes a real withdrawal case and a review walkthrough. See the [science](docs/SCIENTIFIC-DATA-POLICY.md) and [licence](docs/DATA-LICENSE-POLICY.md) policies before submitting images, identifications or claims.

## Report a record or a correction

Use the specimen, scientific correction or rights issue template. Share stable public record links and IDs. Omit exact locations, unpublished images, contact details, EXIF, raw API dumps and other sensitive information. A minimal public rights report needs only a media ID, public source and requested action. Use a private channel to a maintainer if supporting evidence is sensitive.

Keep working copies in ignored `data/cache/`. The CLI accepts a single UTF-8 JSON object up to 32 KiB with `schema_version` 1, a `kind` and an HTTPS `source`. The issue templates list the fields for each kind.

```sh
python -m pipeline.contributions inspect data/cache/proposal.json
python -m pipeline.contributions impact med:777939133
python -m pipeline.contributions inspect data/review/withdrawal-example.json
```

For a new specimen, a maintainer independently collects and checks the source. Save just the returned `collection_plan` object as a line in `data/cache/plan.jsonl`. Stage it with the existing rate-limited collector. Replace the timestamp below with its printed directory name.

```sh
python -m pipeline.intake_stage --stage data/cache/plan.jsonl
python -m pipeline.contributions inspect data/cache/proposal.json --staged data/cache/staged/TIMESTAMP
```

Check the original image at full resolution, the contributor and attribution, both rights layers, the community determination, conflicting authorities and known exceptions. Inspecting a proposal never adds it to the release. Evidence gaps, disputes and unclear rights stay in quarantine. Verify only public material through normal access. Respect rate limits and stop on a throttled response.

## Review and maintenance

Ask an independent reviewer to reproduce the finding and document the exact version, scope, caveats, citations and image digests. The Chinese guide lists the fields checked by `inspect --review`. Confirm authorship and independence in the PR against its current head and actual evidence. File contents cannot authenticate a reviewer. Identify automated work as such. Follow repository protection rules.

For withdrawal, run `impact`, suspend distribution, record the reason and release in `data/intake/quarantine.json`, retire both web renditions and remove or re-review dependent annotations and tasks. Update the worker cache version through the build and retest offline upgrades. Preserve history and receipts. Release a reviewed fix without silently editing an earlier tag or replacing public archives. Correct later mistakes on a new branch and recheck rights before restoring any material.

Keep source under AGPL-3.0. Only project-owned structured facts can be dedicated to CC0. Original text uses CC BY 4.0. The project admits new iNaturalist images only when both the observation and photograph independently permit reuse under CC0 1.0 or CC BY 4.0. Preserve the original rights, notices, modification history and contributor credit. Never fabricate evidence or lower a gate. Keep the shipped game static and independent of paid or online model services.

## Reproduce and verify

Use Python 3.12 with `python -m pip install -r requirements.txt`, and the Node version in [CI](.github/workflows/ci.yml). Branch from `main`. Change reviewed inputs or the code that derives public data. Regenerate the outputs.

```sh
python -m pipeline.build
python scripts/gen-notices.py
python scripts/verify-release.py
python scripts/acceptance.py --out data/cache/acceptance.json
python -m pipeline.contributions snapshot
python -m pipeline.contributions audit
python -m unittest discover -s tests
cd app
npm ci
npx playwright install chromium firefox webkit
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm run test:e2e
```

Compare the snapshot with `data/review/corpus.lock.json`. Review changes against cited sources and record any withdrawals, failed candidates or corrections. Only then update the lock with the reviewed UTF-8 JSON and rerun all checks. CI checks it in the Python test suite. A matching digest proves consistency of the recorded snapshot. Scientific approval depends on the underlying evidence and review record.

Use `PW_PORT` to select a free test port. Link the evidence, coverage changes and gate results in the PR. See the [acceptance matrix](docs/ACCEPTANCE-MATRIX.md) for clean checkout, public asset and production checks.

## What this project is

A static, offline-capable, bilingual web game for learning insect taxonomy, built
on real, licence-clean specimen & observation photographs. Monorepo:

```
app/        static TypeScript/Vite game (Vitest unit + Playwright e2e)
pipeline/   reproducible data pipeline (Python 3.12, offline-runnable)
data/       schemas, derived records, release dataset, manifests
scripts/    acceptance / verify-release / notice generators
docs/       audit reports, decisions, execution state, blockers, changelog
```


## Environment and changes

Use Python 3.12 with `python -m pip install -r requirements.txt` and Node 26.14.0, matching CI. Branch from main and edit reviewed source records. Regenerate the public data, API and attribution files with the pipeline above. The main CI workflow verifies committed outputs and compares a new build with them. A changed reviewed snapshot will stop verification until its differences are reviewed and recorded.

## Non-negotiable rules

- **Never fabricate** test results, species records, sources, licences or review
  evidence.
- **Never lower a gate**, delete a failing test, or weaken an assertion to make CI
  pass. If a gate label and threshold disagree, fix the threshold to match the
  claim (e.g. `min_confusable(12)` truly requires 12).
- **Licences are enforced at photo level.** Only CC0 1.0 and CC BY 4.0 may enter
  a release; CC BY-NC / ND / SA and any unlicensed asset are excluded or
  quarantined. Third-party photographs keep their own licences — they are never
  swept under the AGPL source licence.
- **No paid APIs / online LLMs** in the shipped game. **No access-control or
  rate-limit bypassing** when harvesting. **No copying** of other projects'
  images/characters/music/code/UI.
- Respect source terms: throttle politely, back off on 429, and keep raw
  (non-redistributable) downloads out of git (`data/raw`, `data/cache`).

## Definition of done

Run the complete acceptance suite, including all mandatory checks in the [matrix](docs/ACCEPTANCE-MATRIX.md). Record every new claim and its evidence, the review decision, and the results in the PR.
