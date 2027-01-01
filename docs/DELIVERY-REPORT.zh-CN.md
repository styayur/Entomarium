# Entomarium v0.1.0 — Specimen · 交付验收报告

2026-12-26 · **STABLE_RELEASED**

本报告记录首发时的生产部署、数据和测试结果。复现本版请检出 [v0.1.0](https://github.com/styayur/Entomarium/tree/v0.1.0)（`6d52321`）。[正式发行页](https://github.com/styayur/Entomarium/releases/tag/v0.1.0)提供应用、数据、许可、验收记录及校验清单。现行用法见[项目首页](../README.md)。

## 1. 首发验收结果

[主线 CI](https://github.com/styayur/Entomarium/actions/runs/51962968010) 与 CodeQL 通过。下表列出构建及本地验收结果。生产站点的 12 项 Chromium 测试也全部通过。

| 门禁集合 | 工具 | 结果 | 说明 |
|---|---|---|---|
| 数据硬门禁 | `pipeline/build.py` | **PASS（15 项）** | json_schema、license_compliance、provenance_complete、hierarchy_consistency、no_restricted_in_release、referential_integrity、answer_consistency、train_test_disjoint、no_exact_duplicates、media_files_present、min_orders/species/images/quizzes/confusable 等 |
| 离线复检 | `scripts/verify-release.py` | **PASS（12 项）** | 直接对已提交 `app/public/data/` 复算：许可白名单、溯源完整、资源文件在位、引用完整性、训练/测试不相交、无完全重复、数量门槛 |
| 类型检查 | `tsc --noEmit` | **PASS** | — |
| 静态检查 | `eslint .` | **PASS** | exit 0 |
| 单元测试 | `vitest run` | **PASS（10/10）** | i18n 6 + store 4 |
| 生产构建 | `vite build` | **PASS** | 产出 index.html、哈希 JS/CSS、data/*.json、sw.js、manifest.webmanifest |
| 端到端 | `playwright test`（Chromium，真实浏览器，跑在构建产物上） | **PASS（12/12）** | 启动/外壳/导航、每路由渲染、分类答题揭示、收藏持久化、**语言切换实时更新外壳**、标本检索过滤、**移动 390×844 + 桌面 1280×800 布局无横向溢出**、**PWA manifest/SW 就绪且 SW 激活**、**离线重载仍可渲染**、**全站零 console 错误/请求失败/4xx-5xx**、**无障碍（alt、aria-current/pressed、外链 rel=noopener）** |

门禁曾出现标签和实现不符的问题。`min_confusable(12)` 实际只要求 6 组。首发前补入 6 组跨目配对并将阈值提高到 12 组。其余四项修复见[独立复验报告](RELEASE-VERIFICATION.zh-CN.md)。

## 2. 首发语料规模（据该标签的 `app/public/data/`）

- **目 Orders：12**（门槛 ≥12）——蜚蠊、鞘翅、革翅、双翅、半翅、膜翅、鳞翅、螳螂、脉翅、蜻蜓、直翅、竹节虫。
- **有图种名：270**（门槛 ≥120）。按来源分类编号统计则为 271，见清单中的 `species_taxa`。
- **图像 Images：389**（门槛 ≥240）——**全部为观察照片**（kind=observation），**无 AI 生成或重绘动物**。
- **测验 Quizzes：291**（门槛 ≥120）——分类 239 / 对比 40 / 形态 12。
- **易混类群 Confusable groups：12**（门槛 ≥12）——贝氏/拟态/易混配对，跨目设计。

## 3. 数据来源与许可

- **许可证**：CC0 **71** + CC BY **318** = 389，全部**逐张照片**按 `photo.license_code` 复核。首发以每张照片的许可为准，不能用观察许可代替。NC/ND/SA/PD-歧义一律丢弃或隔离。
- **溯源**：389 张图像均逐图记录署名、来源链接、SHA-256、感知哈希；WebP 仅做尺寸派生、无裁剪。
- **训练/测试**：集合互斥（train_test_disjoint 通过）。
- **分类谱系**：来自 iNaturalist `/v1/taxa`，目名按 `taxon_id` 规范化（Phasmida→Phasmatodea 同义处理）。
- **署名产物**：`ATTRIBUTIONS.json` / `THIRD-PARTY-NOTICES.md` / `DATA-SOURCES.md`（由 `scripts/gen-notices.py` 生成，389 图，cc0:71 / cc-by:318）。
- **许可（项目自身）**：源码 AGPL-3.0；项目有权授权的原创结构化数据 CC0；本项目**原创**文字/教学素材 CC BY 4.0；第三方图像**保留其原始许可**并逐一署名。

## 4. P0 开放数据审计结论

[来源登记表](audit/source-register.json)列出 13 个来源。首版只采用 iNaturalist 的照片。Wikimedia Commons、GBIF、Zenodo 和 Catalogue of Life 留作补充资料候选。GBIF 当时约 43.6% 的昆虫观察记录标注为 CC BY-NC，不能由记录许可推定照片许可。Commons 样本中部分文件要求相同方式共享，另一些缺少许可元数据。

其余八个来源因限流、连接受阻、无法确定数据集或未查到适用接口等原因，未能核实再分发条件。见[综合报告](audit/open-data-feasibility.zh-CN.md)、[抽样方法](audit/sampling-methodology.md)与[风险记录](audit/risks-and-limitations.md)。

## 5. 应用与离线能力

- Vite 6 + 原生 TypeScript（无框架），hash 路由 SPA，`base=/Entomarium/` 适配 GitHub Pages 项目站点。
- 五种玩法模式：分类（Taxonomy）、形态（Morphology）、对比（Comparison）、二分检索（Dichotomy/Key）、标本馆（Collection），另有 About。
- 运行时从 `app/public/data` 惰性取 JSON + IndexedDB 回退 + Service Worker（离线可用，进度本机保存，无需登录）。
- Pearlite727 风格博物馆美学：纸张/墨色原创设计令牌、仅系统字体；**未复制任何第三方游戏的图像/角色/音乐/代码/界面素材**。

## 6. 环境与故障

首次构建时主机负载较高，Vite 长时间没有输出。预览端口 4173 被其他服务占用，浏览器收到了 404。后续在负载较低时完成构建，再使用 `PW_PORT` 选择空闲端口预览。端到端测试还暴露了导航文案未刷新、Service Worker 注册过迟及缓存方法调用有误三个问题，修复后 12 项均通过。

## 7. 在 v0.1.0 标签复现

以下命令只适用于这个历史版本。使用隔离环境和该标签的依赖。现行依赖与历史解码器的差异见[安全说明](../SECURITY.md)。

```sh
python -m pip install -r requirements.txt
python scripts/verify-release.py
python scripts/acceptance.py --label v0.1.0-clean-checkout
cd app
npm ci
npx playwright install chromium
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm run test:e2e
```

**请先验证标签自带的语料。** 上述检查针对已提交的数据。首版生成器依赖未入库的分类和配对缓存。在空缓存副本运行 `python -m pipeline.build` 会覆盖原表，只得到 283 题和 0 个易混组，而且进程仍返回 0。此时 `min_confusable(12)` 失败，再运行 `python scripts/verify-release.py` 会返回 1。仅在独立副本中重现这一[历史问题](CONSTRUCTION-REPORT.zh-CN.md)。

## 8. 发布与复验

经授权建立公开仓库、设置分支保护并部署 Pages 后，项目发布了带注释的标签和正式版，当时标为 Latest。重新下载五件附件后，按清单核对的四个文件摘要均一致，离线验收通过 40 项。从标签重新克隆的副本也通过了数据、构建及 12 项浏览器测试。详见[独立复验记录](RELEASE-VERIFICATION.zh-CN.md)。

## 9. 已知限制（详见 `docs/audit/risks-and-limitations.md`）

- 中文俗名多为社区未核验（约 40% 覆盖），已标 `community-unverified`，科学名为权威回退。
- 形态/检索/对比文字为教科书共识而非逐标本专家复核，标 `curated-teaching` 并附可见声明。
- 单图最强安全断言为**目级**；科为浏览元数据，不因单图考察种/科。
- 首发覆盖 12 目、270 个有图种名及 389 张照片，达到教学样本的数量门槛。下一阶段曾提出 18 目、300 种、900 图的扩展目标。关于形态词表、诊断配图及可回溯检索的建议见[首发复验报告末节](RELEASE-VERIFICATION.zh-CN.md)，实际交付见[版本记录](../CHANGELOG.md)。
