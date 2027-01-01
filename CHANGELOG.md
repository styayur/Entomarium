# Changelog

## v0.20.0 Scientia

### 中文

[打开鉴定工作台](https://styayur.github.io/Entomarium/#/key) · [浏览馆藏](https://styayur.github.io/Entomarium/#/collection) · [科学评测](https://github.com/styayur/Entomarium/blob/v0.20.0/docs/audit/scientia/prospective/report.zh-CN.md)

可用同一标本的多张照片检索候选，按结构、测量区间及证据冲突逐步复查。馆藏提供 3,140 张照片、1,155 个对齐接受名的有图物种、554 个形态热点及 86 科的成虫参考型。照片在本机处理。可选的 DINOv2 量化权重需自行提供。

**仅本版豁免三项科学门禁。** 历史目级正确实答为 1/160，要求至少 6/160。独立科级正确实答为 0/49，要求至少 2/49。科级没有实答，条件正确率无法计算，未达到 90% 要求。其余 25 项自动检查通过。原协议、阈值和失败记录保留。候选排序仅供教学与复查，不能据此确认科或种。

### English

Compare multiple views of one specimen, inspect measurements and conflicting observations, and follow the evidence behind provisional identifications. Photos stay on your device. Optional DINOv2 weights are supplied locally.

**Three scientific criteria were waived for v0.20.0 only.** Correct order answers reached 1/160 historical cases against a minimum of 6. Correct family answers reached 0/49 independent cases against a minimum of 2. With no family answers, conditional precision is undefined and the 90% minimum remains unmet. The other 25 automated checks passed. Candidate rankings are educational leads. No comprehensive human expert certification is claimed.

[Protocol](https://github.com/styayur/Entomarium/blob/v0.20.0/docs/audit/scientia/protocol.json) · [Results](https://github.com/styayur/Entomarium/blob/v0.20.0/docs/audit/scientia/prospective/gates.json) · [Replay instructions](https://github.com/styayur/Entomarium/blob/v0.20.0/docs/audit/scientia/prospective/REPLAY.zh-CN.md)

### 下载与验证 · Download and verify

按 SHA256SUMS.txt 检查应用、开放数据、本体、基准、许可及验收记录。解开开放数据包，在根目录执行下方命令。Verify the downloads against SHA256SUMS.txt and run the offline check at the root of the extracted open-data archive.

```sh
python -I -S -B scripts/verify-open.py
```

## v0.15.0 Naturalis Stable

### 中文

从[馆藏](https://styayur.github.io/Entomarium/#/collection)按视角、虫态或分类找到照片，在形态工作台对照标本、结构与来源。1,125 个带图物种对齐接受名，3,086 张照片中有 3,065 张可见影像，其中 3,059 张具备种级身份记录并计入发行门槛，另有 21 张迹证。374 个术语、469 个热点和 142 个跨虫态档案可供教学。记录号不同不能证明为不同个体。观察地区不代表天然分布。

[多入口检索](https://styayur.github.io/Entomarium/#/key)展示支持、冲突和缺失证据。原基准 20 例全部拒答。扩展集 160 例仅给出 2 次暂定目，均正确。没有可靠的种级通用鉴定成绩。采用自动化与独立 AI 复核，未经全面人类昆虫学专家认证。[结果与限制](https://github.com/styayur/Entomarium/blob/v0.15.0/docs/NATURALIS.zh-CN.md) · [提交科学纠错](https://github.com/styayur/Entomarium/issues/new)

### English

Explore independent stage observations, compare annotated structures, inspect regional ecology and check the provenance of every photograph. Of 3,086 images, 3,065 show the subject. Of those, 3,059 carry species-level determinations and count toward the release threshold. The remaining 21 show traces or obscured subjects. The release covers 1,125 checklist-aligned species with images and 374 sourced morphology terms.

The general key explains support and conflicts and often abstains. It declined all 20 original observations and returned two correct provisional orders in 160 extended cases. No species-level performance is established. [Read the evaluation](https://github.com/styayur/Entomarium/blob/v0.15.0/docs/audit/naturalis/benchmark-rc.zh-CN.md). Automated checks and independent AI review were used. There is no comprehensive human specialist certification.

### 下载与验证 · Download and verify

核对 SHA256SUMS.txt 后解压开放数据包，在解包根目录执行以下命令。Verify the archive against SHA256SUMS.txt, extract the open-data archive and run the offline verifier at its root.

```sh
python -I -S -B scripts/verify-open.py
python -I -S -B examples/study.py
```

The open-data archive includes Darwin Core terms in JSON-LD, the character matrix, taxonomy mappings, credit records and an internal inventory. The dist archive includes WebP images. Each photo retains its own CC0 or CC BY terms. Application code is AGPL-3.0. Pillow was removed from the processing dependencies.

## v0.9.0 Phylogeny

Explore a cited order-level phylogeny, compare ancestors under competing topologies, inspect homology and convergence, and practise within evolutionary branches. Adds a phylogeny API resource and evidence links.

## v0.8.0 Ontogeny

Explore nine cited species life cycles, compare stages across independent observations, and practise stage identification, sequence and metamorphosis.

## v0.7.0 Biodiversity

Adds licence-aware source discovery, a Zoraptera record, more specimen views and life stages, and extended comparative keys and morphology.

## v0.6.1 Assurance

Create scoped sessions with saved selections, photo and lineage questions, marked anatomy, cited field exercises and local review. Close the previous cycle with the accepted v0.2 LCP exception.

## 0.6.0 · Entomogenesis

- Study one photograph across classification, anatomy, identification, comparisons, ecology and training. The workbench keeps evidence and licence links beside observations.
- Publish a versioned static API and a portable open-data archive with a graph, JSONL, CSV, schemas, credits and a standard-library verifier. Version 1 has 4,775 nodes and 9,401 directed edges.
- Bind 95 bilingual teaching statements to 56 sources. Revise 36 statements and refresh 166 legacy explanations without changing any answer or photo. Keep separate source determinations and checklist states.
- Verify table bytes before use. Keep held-out observations out of direct training links. Test the graph offline and on narrow screens.
- Add specimen, scientific correction and rights review paths, a snapshot regression check and withdrawal tracing. Update build and test dependencies and pin CI to Node 26.14.0.

## 0.5.0 · Ecology

- Explore habitats, seasonal and range evidence, life stages and documented interactions for 80 species.
- Show credited occurrence histograms by continent and month, withhold sensitive and uncertain locations and link four field exercises to reviewed sources.
- Cite Chinese names for all 24 orders. Keep older photo and progress records available offline.

## 0.4.0 · Discernment

- Bring 24 orders into the gallery. Keep adult keys within their documented scope.
- Add five modes with photo-linked feedback, delayed review, unseen observations and portable local progress.
- Repartition three paired comparisons to prevent leakage across training and transfer.

## 0.3.0 · Taxonomy

- Explore a bilingual tree of 724 nodes, inspect the name evidence and follow a checked branch to a specimen or an adult family comparison.
- Add 97 photographs, 39 terms and 65 local marks. Start downloading the first photograph in parallel with the corpus.

## 0.2.0 · Morphology

- Versioned observation evidence, checked photo regions, adult key with uncertainty and backtracking, dual image bench and bilingual glossary.
- Frozen incremental intake with two-level licence checks. Quarantine disputed determinations and hidden evidence.
- Repair the offline build, duplicate answer choices, collection limit, cache scope and image attribution. Check all shipped WebP bytes and observation splits.
- Counts and review limits are recorded in docs/CONSTRUCTION-REPORT.zh-CN.md.

All notable changes to **Entomarium** are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — Specimen (2026-12-26)

First public release: an offline-capable, bilingual (zh-CN / en) insect-taxonomy
learning game built entirely on real, licence-clean specimen & observation
photographs — no generative-AI animals, no fabricated data.

### Added
- **Data pipeline** (`pipeline/`): reproducible, resumable Discover → Fetch →
  Normalize → License-Audit → Taxonomy-Reconcile → Dedup → Media-Validate →
  Annotate → Review → Package → Publish. Primary source iNaturalist with
  **photo-level** CC0 / CC BY re-verification.
- **Release dataset** (`app/public/data/`): **12 orders · 270 species imaged ·
  389 images · 291 quizzes · 12 confusable groups**, 100% provenance-complete
  (per-image attribution, source URL, SHA256, perceptual hash) and 100%
  licence-explicit.
- **Web app** (`app/`): static TypeScript/Vite SPA with five modes —
  Taxonomy, Morphology, Comparison, Dichotomy key, Collection — plus About;
  bilingual chrome, light/dark, installable PWA with offline base cache.
- **Acceptance gates** (`pipeline/build.py`, `scripts/verify-release.py`,
  `scripts/acceptance.py`): 15 hard data gates + a 40-check deep acceptance
  instrument; the build refuses to emit a release that fails any gate.
- **Tests**: Vitest unit (10) + Playwright e2e (12) covering boot, every route,
  answer flow, favourites, language switch + persistence, collection search,
  mobile/desktop layout, PWA/offline, and network/console/a11y hygiene.
- **P0 open-data audit** (`docs/audit/`): 13-source feasibility & licence study
  with tiered MEASURED / SAMPLED / UNKNOWN verdicts.
- **CI/CD** (`.github/workflows/`): `ci.yml` (data · app · e2e · Pages) and
  `codeql.yml` (Python + JavaScript/TypeScript); Dependabot for npm, pip and
  Actions.
- Licensing: **AGPL-3.0** source, **CC0** project-authored structured data,
  **CC BY 4.0** original content; third-party photographs retain their own
  licences (`ATTRIBUTIONS.json`, `THIRD-PARTY-NOTICES.md`).

### Notes
- Scientific names reconciled against the iNaturalist ranked lineage; the order
  name is canonicalised by taxon id (e.g. Phasmida → Phasmatodea).
- Chinese common names are community-contributed and flagged
  `community-unverified`; morphology / key / comparison text is textbook-consensus
  and labelled `curated-teaching`.

### Plans recorded at the time

The original [roadmap](docs/DELIVERY-REPORT.zh-CN.md) proposed a larger trait vocabulary, diagnostic illustrations and an interactive dichotomous key for Morphology. See the 0.2.0 entry above for the features delivered.
