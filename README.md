# Entomarium · Specimen 标本

> An open, verifiable insect-taxonomy learning game built entirely on **real,
> licence-clean specimen & observation photographs** — no generative-AI animals,
> no fabricated data. · 一款基于**真实、许可合规**的标本/观察照片构建的开放昆虫分类学习游戏。

**v0.1.0 — Specimen** · Source **AGPL-3.0** · Structured data **CC0** · Original
content **CC BY 4.0** · Third-party photographs retain their own licences.

---

## What it is

Entomarium is a static, offline-capable web game for learning how entomologists
actually tell insects apart. Five modes:

| Mode | 中文 | What you do |
|------|------|-------------|
| **Taxonomy** | 分类 | Drag or click a specimen onto the order it belongs to; every answer explains *why*. |
| **Morphology** | 形态 | Zoom real photographs, study graded wing/antenna/leg/body traits — defining vs common-not-universal vs auxiliary. |
| **Comparison** | 辨析 | 12 classic confusable look-alike pairs (bee↔hoverfly, ant↔termite, …) side by side. |
| **Dichotomy** | 检索 | A simplified teaching key (couplets), honestly labelled as teaching-level. |
| **Collection** | 馆藏 | Browse & search every specimen, keep local favourites — **no login, no account**. |

Bilingual **zh-CN / en**, plus a combined mode. Light/dark. Responsive. Installable
(PWA) with basic offline support.

## Why the numbers are trustworthy

Every image carries: unique ID, source record + original URL, creator, **per-photo**
licence (name + version + URL), attribution, retrieval time, SHA256 (original *and*
derived), dimensions, a processing log, the linked taxon, and a review status.
Scientific names are reconciled against the iNaturalist ranked lineage; Chinese
common names are flagged **community-unverified** because they are. Nothing that
could not be licensed for redistribution is shipped, and the build **refuses to
produce a release** that fails any gate.

```
v0.1 dataset (measured): 12 orders · 270 species imaged · 389 images · 291 quizzes · 12 confusable groups
(taxon backbone carries 295 named species nodes)
licences in release: CC0 71 · CC BY 318   → 100% provenance-complete, 100% licence-explicit
```

## Repository layout

```
app/        static TypeScript/Vite game (Vitest unit + Playwright e2e)
pipeline/   reproducible data pipeline (discover→fetch→normalize→license→taxon→dedup→media→build)
data/       schemas, derived records, release dataset, manifests
docs/       audit reports, execution state, decisions, blockers
scripts/    notice/attribution generators
```

## Getting a copy running

```bash
# 1. dataset (already committed under app/public/data; re-run to reproduce)
python -m venv .venv && . .venv/bin/activate    # or Scripts on Windows
pip install requests Pillow jsonschema
python -m pipeline.collect && python -m pipeline.confusable
python -m pipeline.taxonomy && python -m pipeline.media && python -m pipeline.build

# 2. the game
cd app && npm install
npm run dev        # http://localhost:5173/Entomarium/
npm run build      # typecheck + bundle into app/dist
npm run test:unit  # Vitest
npm run test:e2e   # Playwright (needs `npx playwright install chromium`)
```

`pipeline.build` prints a gate report and exits non-zero if any hard gate fails —
it is the same gate the CI runs.

## Reproducibility & audit

- `docs/audit/open-data-feasibility.zh-CN.md` — 13-source feasibility & licence admission study.
- `docs/audit/source-register.json`, `license-matrix.json`, `taxonomic-coverage.json`, `media-coverage.json`, `source-evidence.json`.
- `ATTRIBUTIONS.json` / `THIRD-PARTY-NOTICES.md` / `DATA-SOURCES.md` — generated from the shipped corpus.
- `docs/DECISIONS.md`, `docs/EXECUTION-STATE.md`, `docs/BLOCKERS.md`.
- `docs/DELIVERY-REPORT.zh-CN.md` — full acceptance report (all gate results + release status).

## Licensing

- **Source code** → AGPL-3.0 ([LICENSE](LICENSE)).
- **Structured data this project authored** → CC0 ([LICENSE-DATA](LICENSE-DATA)).
- **Original written content** → CC BY 4.0 ([LICENSE-CONTENT](LICENSE-CONTENT)).
- **Third-party photographs** → remain under their contributors' Creative Commons licences; see `ATTRIBUTIONS.json`.

Entomarium is an independent work. It contains **no assets, characters, music, code
or interface material from any other game**, and uses **no generative AI to redraw
real specimens**.

## Status

**STABLE_RELEASED** — v0.1.0 — Specimen is publicly released, deployed and
independently re-verified. Every acceptance gate passes with real, commit-bound
evidence: data HARD-GATE 15/15, offline `verify-release` 12/12, the deep
`acceptance.py` instrument 40/40, typecheck, lint, unit 10/10, `vite build`, and
Playwright e2e in a real Chromium — run **both** against a local preview (12/12)
**and** the live production URL (12/12). Full accounting lives in
`docs/DELIVERY-REPORT.zh-CN.md` and `docs/RELEASE-VERIFICATION.zh-CN.md`.

- Repo: <https://github.com/styayur/Entomarium>
- Live site: <https://styayur.github.io/Entomarium/>
- Release: <https://github.com/styayur/Entomarium/releases/tag/v0.1.0> (Stable / Latest, with SHA256SUMS)
- CI (data · app · e2e · Pages) and CodeQL (Python + JS/TS) are green at the `v0.1.0` tag,
  and a clean-checkout re-clone of the tag independently re-ran every gate.
