# Entomarium · Scientia

[进入馆藏](https://styayur.github.io/Entomarium/#/collection) · [鉴定工作台](https://styayur.github.io/Entomarium/#/key) · [研究报告](docs/audit/scientia/prospective/report.zh-CN.md) · [v0.20.0 下载](https://github.com/styayur/Entomarium/releases/tag/v0.20.0)

先挑一张标本照片，观察触角、翅或足，再到鉴定工作台记录看得清的结构。把候选放回馆藏中对照，无法判断的特征可以留空。

Pick a specimen in the [collection](https://styayur.github.io/Entomarium/#/collection). In the [identification key](https://styayur.github.io/Entomarium/#/key), begin with a structure you can see, then compare the candidates with other views. Treat them as leads for further study.

**Scientia 0.20.0** 收录 3,140 张照片，3,113 张计入合格图像，1,155 个具图物种对齐接受名。工作台支持同标本多视角检索、86 科成虫结构比较和 554 个形态热点。可从任意可见结构开始，逐步补充观察和复查冲突。

**鉴定限制**　三项科学评估要求仅在本版获得豁免。在 160 个历史样例中，目级鉴定答对 1 个。49 个独立样例均未给出科级判断，无法据此计算作答时的科级正确率。请把候选作为复查线索。[发行说明](CHANGELOG.md) · [逐项结果](docs/audit/scientia/prospective/gates.json)

**Scientific scope.** Three criteria were waived for this release only. The key correctly answered 1 of 160 historical cases at order level and abstained at family level for all 49 independent cases. Family precision is unknown. The collection uses traceable source records, automated checks and AI review. There is no comprehensive human entomologist certification. [Replay the study](docs/audit/scientia/prospective/REPLAY.zh-CN.md) or [report a correction](https://github.com/styayur/Entomarium/issues/new). Do not include precise locations or private information.

[Explore the evolutionary tree](https://styayur.github.io/Entomarium/#/phylogeny) or open the [taxonomic catalogue](https://styayur.github.io/Entomarium/#/tree). Compare two orders, switch among three early winged-insect hypotheses and follow references or a clade into practice. [Phylogeny API](https://styayur.github.io/Entomarium/api/v1/phylogeny.json) · [版本与科学边界](docs/PHYLOGENY.zh-CN.md)

[Custom practice](https://styayur.github.io/Entomarium/#/practice?kind=custom) uses only the selected descendants. Save scopes in this browser, repeat errors and revisit concepts below 75% accuracy. Backups include saved presets and recent scores in the portable backup. Importing an older backup leaves these two fields unchanged.

**v0.6.0 Entomogenesis** See the [final report and evidence](docs/ENTOMOGENESIS-FINAL-REPORT.zh-CN.md) for the full release matrix, coverage, verification steps and performance exception. The [construction log](docs/CONSTRUCTION-REPORT.zh-CN.md) preserves the original measurements.
See the [roadmap](docs/ROADMAP.zh-CN.md), [scientific policy](docs/SCIENTIFIC-DATA-POLICY.md),
[licensing policy](docs/DATA-LICENSE-POLICY.md) and [acceptance matrix](docs/ACCEPTANCE-MATRIX.md).

Open [Specimen study](https://styayur.github.io/Entomarium/#/study) to keep one photograph in view while following its classification, marks, evidence, licence and related exercises. Compare another photograph or investigate the field account. Start with the [versioned public API](https://styayur.github.io/Entomarium/api/v1/index.json), the [data dictionary and offline examples](docs/OPEN-DATA.zh-CN.md) or the [review workflow](docs/CONTRIBUTIONS.zh-CN.md).

The collection covers 25 orders, 271 families, 935 genera and 1,210 photographed species names. Its 3,140 images have separate photo credits. Species names follow source determinations, with checklist matches and pending names kept distinct. Ecological evidence covers 113 species.

See the [Biodiversity intake](docs/BIODIVERSITY.zh-CN.md) for licence screening and collection updates.

Explore [life history](https://styayur.github.io/Entomarium/#/ontogeny) for twelve species. Compare separate observations or try a stage or ordering exercise. Each view has an observation annotation and each sequence has a species citation. See [development evidence](data/ecology/development.json) and the [source records](data/ecology/supplement.json).

Explore **Ecology** to filter by habitat or recorded continent. Read the source and life stage for each account before trying a field exercise. The [review](docs/audit/ecology-v0.5.zh-CN.md) distinguishes published claims from the [observation sample](docs/audit/geography-v0.5.zh-CN.md).

Use **Practice** to compare adult forms, explain a visible feature or try an unseen observation. Review your errors and back up progress locally.

Choose a collection photograph and open **Morphology**. You can change views,
zoom with the keyboard, inspect checked regions and their citations, and compare
a second specimen. Use **Key** to test adult forms. Skip hidden features and
review alternatives before making an identification. Photo annotations describe
only the exact image to which they are attached. Sex and developmental stage,
when present, refer to the source observation.

中文说明见 [形态图谱核查记录](docs/audit/atlas.zh-CN.md) 和
[图片准入记录](docs/audit/intake-v0.2.zh-CN.md)。历史基线的 270 种与 389 张图
仅描述首发快照。此分支的实测数量由 [构建清单](app/public/data/manifest.json) 提供。

> An open, verifiable insect-taxonomy learning game built entirely on **real,
> licence-clean specimen & observation photographs** — no generative-AI animals,
> no fabricated data. · 一款基于**真实、许可合规**的标本/观察照片构建的开放昆虫分类学习游戏。

**Entomarium** · Source **AGPL-3.0** · Own structured data **CC0** · Original
content **CC BY 4.0** · Third-party records and photographs retain their own licences.

---

## What it is

Entomarium is a static, offline-capable web game for learning how entomologists
actually tell insects apart. The original collection modes include the following.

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
Scientific names are reconciled against the iNaturalist ranked lineage; community names
remain unverified. The tree separately cites documented Chinese usage by source and region. Nothing that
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
pip install -r requirements.txt
python -m pipeline.build
python scripts/gen-notices.py
python scripts/verify-release.py
python scripts/acceptance.py --out data/cache/acceptance.json
python -m unittest discover -s tests

# 2. the game
cd app && npm ci
npm run dev        # http://localhost:5173/Entomarium/
npm run build      # typecheck + bundle into app/dist
npm run test:unit  # Vitest
npx playwright install chromium firefox webkit
npm run test:e2e
```

`pipeline.build` prints a gate report and exits non-zero if any hard gate fails —
CI also checks that rebuilding does not modify committed outputs.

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

## Historical v0.1.0 status at publication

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
