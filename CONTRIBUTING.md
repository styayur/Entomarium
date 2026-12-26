# Contributing to Entomarium

Thanks for your interest. Entomarium is a **science-honest** project: the top
priority is that every shipped fact (an image, a licence, an identification, a
test result) is real, traceable and reproducible.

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

## Environment

- Python 3.12 via [uv](https://docs.astral.sh/uv/):
  `uv venv --python 3.12 .venv` then install `requests`, `Pillow`, `jsonschema`.
- Node ≥ 20 (Vite 6). `cd app && npm install && npx playwright install chromium`.

## Making a change

1. Branch from `main`.
2. For **data** changes, edit the pipeline (`pipeline/`) and re-run the offline
   packaging — never hand-edit `app/public/data/*.json`:
   ```
   python -m pipeline.build        # normalize + gates + package
   python scripts/verify-release.py
   python scripts/acceptance.py --out docs/audit/acceptance-data.json
   ```
3. For **app** changes:
   ```
   cd app
   npm run typecheck && npm run lint && npm run test:unit
   npm run build && npm run test:e2e   # set PW_PORT=<free port> if 4173 is busy
   ```
4. Open a PR that references the affected area and includes the gate output.

## Non-negotiable rules

- **Never fabricate** test results, species records, sources, licences or review
  evidence.
- **Never lower a gate**, delete a failing test, or weaken an assertion to make CI
  pass. If a gate label and threshold disagree, fix the threshold to match the
  claim (e.g. `min_confusable(12)` truly requires 12).
- **Licences are enforced at photo level.** Only CC0 and CC BY (1.0–4.0) may enter
  a release; CC BY-NC / ND / SA and any unlicensed asset are excluded or
  quarantined. Third-party photographs keep their own licences — they are never
  swept under the AGPL source licence.
- **No paid APIs / online LLMs** in the shipped game. **No access-control or
  rate-limit bypassing** when harvesting. **No copying** of other projects'
  images/characters/music/code/UI.
- Respect source terms: throttle politely, back off on 429, and keep raw
  (non-redistributable) downloads out of git (`data/raw`, `data/cache`).

## Definition of done

All of: `pipeline.build` HARD-GATE PASS, `verify-release` PASS, `acceptance.py`
40/40, typecheck + lint + unit green, `vite build` succeeds, Playwright e2e
green, and any new claim backed by an evidence file under `docs/`.
