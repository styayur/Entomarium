# Entomarium · Scientia

[进入馆藏](https://styayur.github.io/Entomarium/#/collection) · [鉴定工作台](https://styayur.github.io/Entomarium/#/key) · [研究报告](docs/audit/scientia/prospective/report.zh-CN.md) · [v0.20.0 下载](https://github.com/styayur/Entomarium/releases/tag/v0.20.0)

Entomarium 是一款用真实照片学习昆虫分类的双语游戏。先挑一张标本照片，观察触角、翅或足，再到鉴定工作台记录看得清的结构。把候选放回馆藏中对照，无法判断的特征可以留空。

Learn insect taxonomy through a bilingual game built around real photographs. Pick a specimen in the [collection](https://styayur.github.io/Entomarium/#/collection). In the [identification key](https://styayur.github.io/Entomarium/#/key), begin with a structure you can see, then compare the candidates with other views. Treat them as leads for further study.

**Scientia 0.20.0** 收录 3,140 张照片，3,113 张计入合格图像，有 1,155 个物种既有照片，又能与名录中的接受名对应。工作台支持同标本多视角检索、86 科成虫结构比较和 554 个形态热点。选取的照片在本机处理。可选的 DINOv2 量化权重需自行提供。

**鉴定限制**　三项科学评估要求仅在本版获得豁免。在 160 个历史样例中，目级鉴定答对 1 个。49 个独立样例均未给出科级判断，无法据此计算作答时的科级正确率。请把候选作为复查线索。馆藏经过自动检查和 AI 复核，未获人类昆虫学专家全面认证。[发行说明](CHANGELOG.md) · [逐项结果](docs/audit/scientia/prospective/gates.json)

**Scientific scope.** Three criteria were waived for this release only. The key correctly answered 1 of 160 historical cases at order level and abstained at family level for all 49 independent cases. With no family answers, family precision is undefined. The collection uses traceable source records, automated checks and AI review. There is no comprehensive human entomologist certification. [Replay the study](docs/audit/scientia/prospective/REPLAY.zh-CN.md) or [report a correction](https://github.com/styayur/Entomarium/issues/new). Do not include precise locations or private information.

## Explore the collection · 标本馆

Scientia 0.20.0 includes 3,140 photographs, of which 3,113 qualify for the scientific count. The catalogue covers 25 orders, 271 families, 935 genera and 1,210 photographed species names. Of the photographed species, 1,155 have been matched to accepted names. The key can compare multiple views of one specimen. Photos you choose stay on your device. To use the optional DINOv2 model, provide the quantized weights locally.

| View | Try this |
|---|---|
| [Collection · 标本馆](https://styayur.github.io/Entomarium/#/collection) | Search for a specimen and save a favourite in this browser. Open [Specimen study](https://styayur.github.io/Entomarium/#/study) to see its classification, evidence, credit and related exercises. |
| [Morphology · 形态](https://styayur.github.io/Entomarium/#/morphology) | Zoom in with the keyboard and inspect one of 554 marked regions. A mark describes that particular view. Sex and developmental stage come from the source observation when available. |
| [Key · 检索](https://styayur.github.io/Entomarium/#/key) | Compare adult structures across 86 families in eight orders. The traditional key on the same page covers typical adults of 12 orders. Skip features you cannot see. |
| [Taxon tree · 分类树](https://styayur.github.io/Entomarium/#/tree) | Look up a name or follow a branch into practice. In the [evolutionary tree](https://styayur.github.io/Entomarium/#/phylogeny), compare orders and switch among three hypotheses about early winged insects. |
| [Ecology · 生态](https://styayur.github.io/Entomarium/#/ecology) | Filter accounts for 113 species by habitat or recorded continent. In [life history](https://styayur.github.io/Entomarium/#/ontogeny), compare stages for twelve species using separate observations. |
| [Taxonomy · 分类](https://styayur.github.io/Entomarium/#/taxonomy) and [Compare · 对比](https://styayur.github.io/Entomarium/#/comparison) | Match a specimen to an order, read the explanation or study one of twelve pairs of look-alikes side by side. |
| [Train · 练习](https://styayur.github.io/Entomarium/#/practice?kind=custom) | Choose a group for custom practice. Review errors and revisit concepts below 75% accuracy. [Back up progress](https://styayur.github.io/Entomarium/#/progress) before switching browsers. Older backups without session data leave saved presets and recent scores unchanged. |

The game supports Chinese, English and a combined view, with light and dark themes. No account is required. The installed app can work offline with cached data and photos. Open the views you need while connected. The cache holds only a selection of images.

## Evidence and reuse · 数据与证据

- [Build manifest](app/public/data/manifest.json) · [Biodiversity intake](docs/BIODIVERSITY.zh-CN.md) · [Scientific policy](docs/SCIENTIFIC-DATA-POLICY.md) · [Licence policy](docs/DATA-LICENSE-POLICY.md). Each collection photograph has a source record, per-photo licence, credit, review status and checksums for the downloaded input and both WebP renditions. The input can be a resized copy. See [data sources](DATA-SOURCES.md) and [credits](THIRD-PARTY-NOTICES.md).
- [Public API](https://styayur.github.io/Entomarium/api/v1/index.json) · [Data dictionary and offline examples](docs/OPEN-DATA.zh-CN.md) · [Phylogeny API](https://styayur.github.io/Entomarium/api/v1/phylogeny.json) · [版本与科学边界](docs/PHYLOGENY.zh-CN.md). Species names follow source determinations. The tree cites Chinese usage by source and region. Community names remain unverified.
- [Development evidence](data/ecology/development.json) · [Source records](data/ecology/supplement.json) · [Ecology review](docs/audit/ecology-v0.5.zh-CN.md) · [Observation sample](docs/audit/geography-v0.5.zh-CN.md). A recorded location alone cannot establish a species’ natural range.
- [形态图谱核查记录](docs/audit/atlas.zh-CN.md) · [图片准入记录](docs/audit/intake-v0.2.zh-CN.md) · [投稿与复核](docs/CONTRIBUTIONS.zh-CN.md)。早期报告中的数量只适用于各自的快照。

## Repository layout

```
app/        static TypeScript/Vite game (Vitest unit + Playwright e2e)
pipeline/   reproducible data pipeline (discover→fetch→normalize→license→taxon→dedup→media→build)
data/       schemas, derived records, release dataset, manifests
docs/       audit reports, execution state, decisions, blockers
scripts/    notice/attribution generators
```

## Run locally

Use the Node.js version in [CI](.github/workflows/ci.yml). The repository includes the dataset in `app/public/data`, so you can start the game without rebuilding it.

```sh
cd app
npm ci
npm run dev
```

Open the URL printed by Vite, normally <http://127.0.0.1:5173/Entomarium/>. To try offline use, stop the development server and run `npm run build` followed by `npm run preview` from `app`. The service worker runs in the production build.

For Python 3.12 setup, data reproduction and browser tests, follow [Contributing](CONTRIBUTING.md#reproduce-and-verify). CI checks the committed outputs against a fresh build. The [acceptance matrix](docs/ACCEPTANCE-MATRIX.md) separates regression checks from release-specific evidence.

## Licensing

- **Source code** → AGPL-3.0 ([LICENSE](LICENSE)).
- **Structured data this project authored** → CC0 ([LICENSE-DATA](LICENSE-DATA)).
- **Original written content** → CC BY 4.0 ([LICENSE-CONTENT](LICENSE-CONTENT)).
- **Third-party photographs** → remain under their contributors' Creative Commons licences; see `ATTRIBUTIONS.json`.

Entomarium is an independent work. It contains **no assets, characters, music, code
or interface material from any other game**, and uses **no generative AI to redraw
real specimens**.

## Earlier releases

The [roadmap](docs/ROADMAP.zh-CN.md) records historical targets. The [Entomogenesis v0.6.0 report](docs/ENTOMOGENESIS-FINAL-REPORT.zh-CN.md) and [construction log](docs/CONSTRUCTION-REPORT.zh-CN.md) document coverage, tests and a performance exception. See the [decisions](docs/DECISIONS.md), [execution record](docs/EXECUTION-STATE.md) and [blockers](docs/BLOCKERS.md) for their context.

### Specimen v0.1.0 at publication

The first release included 12 orders, 270 photographed species, 389 photographs (71 CC0 and 318 CC BY), 291 quizzes and 12 groups of look-alikes. The taxonomic backbone contained 295 named species nodes. The [source feasibility study](docs/audit/open-data-feasibility.zh-CN.md) compares 13 sources. Its [register](docs/audit/source-register.json), [licence matrix](docs/audit/license-matrix.json), [taxonomic coverage](docs/audit/taxonomic-coverage.json), [media coverage](docs/audit/media-coverage.json) and [source evidence](docs/audit/source-evidence.json) describe that initial assessment.

The [v0.1.0 release](https://github.com/styayur/Entomarium/releases/tag/v0.1.0) passed 15 data gates, 12 offline verification checks, 40 acceptance checks and 10 unit tests. Type checking, lint, build, CI and CodeQL passed. All 12 Chromium tests passed on both the local preview and the live site. See the [delivery report](docs/DELIVERY-REPORT.zh-CN.md) and [independent verification](docs/RELEASE-VERIFICATION.zh-CN.md) for the clean checkout and download checks.
