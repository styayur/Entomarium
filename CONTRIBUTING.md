# Contributing to Entomarium

The [Chinese submission and review guide](docs/CONTRIBUTIONS.zh-CN.md) includes a real withdrawal case and a review walkthrough. See the [science](docs/SCIENTIFIC-DATA-POLICY.md) and [licence](docs/DATA-LICENSE-POLICY.md) policies before submitting images, identifications or claims.

## Report a record or a correction

Use the specimen, scientific correction or rights issue template. Share stable public record links and IDs. Omit exact locations, unpublished images, contact details, EXIF, raw API dumps and other sensitive information. A media ID is enough to flag a possible rights issue. Include the public source and requested action if known. Use a private channel to a maintainer if supporting evidence is sensitive.

Set up [Python dependencies](#reproduce-and-verify) before using the CLI. Keep working copies in `data/cache/`, which Git ignores. The CLI accepts a single UTF-8 JSON object up to 32 KiB with `schema_version` 1, a `kind` and an HTTPS `source`. The issue templates list the fields for each kind.

```sh
python -m pipeline.contributions inspect data/cache/proposal.json
python -m pipeline.contributions impact med:777939133
python -m pipeline.contributions inspect data/review/withdrawal-example.json
```

For a new specimen, a maintainer independently collects and checks the source. Run `inspect` on the specimen proposal and save just the returned `record.collection_plan` object as a line in `data/cache/plan.jsonl`. Stage it with the existing rate-limited collector. Replace the timestamp below with its printed directory name.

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

Branch from `main`. Use Python 3.12 in a fresh virtual environment and the Node.js version in [CI](.github/workflows/ci.yml). From the repository root, install the Python dependencies and create the ignored working directory if needed.

```sh
python -m pip install -r requirements.txt
python -c "from pathlib import Path; Path('data/cache').mkdir(parents=True, exist_ok=True)"
```

Edit reviewed inputs or the code that derives public data. Rebuild and verify the outputs from the repository root.

```sh
python -m pipeline.build
python scripts/gen-notices.py
python scripts/verify-release.py
python -I -S -B scripts/verify-open.py
python -I -S -B scripts/naturalis-audit.py
python scripts/acceptance.py --out data/cache/acceptance.json
python -m pipeline.contributions snapshot
python -m pipeline.contributions audit
python -m unittest discover -s tests
```

For the app, run the frozen identification checks before testing the production build in all three browser engines.

```sh
cd app
npm ci
node ../scripts/identification-benchmark.mjs
node ../scripts/scientia-check.mjs
npx playwright install chromium firefox webkit
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm run test:e2e
```

Compare the snapshot with `data/review/corpus.lock.json`. Review changes against cited sources and record any withdrawals, failed candidates or corrections. Only then update the lock with the reviewed UTF-8 JSON and rerun all checks. CI checks it in the Python test suite. A matching digest proves consistency of the recorded snapshot. Scientific approval depends on the underlying evidence and review record.

Use `PW_PORT` to select a free test port. Link the evidence, coverage changes and gate results in the PR. See the [acceptance matrix](docs/ACCEPTANCE-MATRIX.md) for clean checkout, public asset and production checks.

## Non-negotiable rules

- **Never fabricate** test results, species records, sources, licences or review
  evidence.
- **Never lower a gate**, delete a failing test, or weaken an assertion to make CI
  pass. If a label and its implementation disagree, check the documented
  requirement and add a regression test. Keep the stricter check in place during review.
- **Check both the photograph and the observation.** Only CC0 1.0 and CC BY 4.0
  are accepted for new iNaturalist submissions; CC BY-NC / ND / SA and any unlicensed asset are excluded or
  quarantined. Third-party photographs keep their own licences — they are never
  swept under the AGPL source licence.
- **No paid APIs / online LLMs** in the shipped game. **No access-control or
  rate-limit bypassing** when harvesting. **No copying** of other projects'
  images/characters/music/code/UI.
- Respect source terms: throttle politely, back off on 429, and keep raw
  (non-redistributable) downloads out of git (`data/raw`, `data/cache`).

## Definition of done

Run the complete acceptance suite, including all mandatory checks in the [matrix](docs/ACCEPTANCE-MATRIX.md). Record every new claim and its evidence, the review decision, and the results in the PR.
