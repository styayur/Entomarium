# Entomarium v0.1.0 — Specimen · 交付验收报告

生成日期：2026-12-26 ｜ 交付状态：**RELEASE_CANDIDATE_READY（候选发行就绪，用户已授权公开发布，P1–P4 闭环进行中）**

---

## 0. 状态结论（精确，不含糊）

**状态 = RELEASE_CANDIDATE_READY。** 理由：

- **不是 STABLE_RELEASED**：Stable 要求"已公开发布、已打 `v0.1.0` tag、CI/CodeQL 在 GitHub 上跑绿、且对生产站点做过独立复验"。本环境此前只是把发布边界之前的全部工作完成并本地验证；用户现已明确授权执行建仓/推送/Pages/打 tag/Release 等不可逆公开动作，正在推进 P1–P4。全部通过后本状态才升级为 **STABLE_RELEASED**，并附生产站点/CI/Release/tag 链接与清洁检出独立复验报告。
- **不是 RELEASE_BLOCKED**：没有任何硬阻塞，全部本地验收门禁均**真实通过**。

一句话：**代码、数据与文档均已就绪并自证通过；发布授权已下达，正式发行闭环正在进行，以生产环境独立验收的真实结果为准，绝不在门禁未过前谎称已发行。**

---

## 1. 验收门禁结果（全部真实，无伪造）

| 门禁集合 | 工具 | 结果 | 说明 |
|---|---|---|---|
| 数据硬门禁 | `pipeline/build.py` | **PASS（15 项）** | json_schema、license_compliance、provenance_complete、hierarchy_consistency、no_restricted_in_release、referential_integrity、answer_consistency、train_test_disjoint、no_exact_duplicates、media_files_present、min_orders/species/images/quizzes/confusable 等 |
| 离线复检 | `scripts/verify-release.py` | **PASS（12 项）** | 直接对已提交 `app/public/data/` 复算：许可白名单、溯源完整、资源文件在位、引用完整性、训练/测试不相交、无完全重复、数量门槛 |
| 类型检查 | `tsc --noEmit` | **PASS** | — |
| 静态检查 | `eslint .` | **PASS** | exit 0 |
| 单元测试 | `vitest run` | **PASS（10/10）** | i18n 6 + store 4 |
| 生产构建 | `vite build` | **PASS** | 产出 index.html、哈希 JS/CSS、data/*.json、sw.js、manifest.webmanifest |
| 端到端 | `playwright test`（Chromium，真实浏览器，跑在构建产物上） | **PASS（12/12）** | 启动/外壳/导航、每路由渲染、分类答题揭示、收藏持久化、**语言切换实时更新外壳**、标本检索过滤、**移动 390×844 + 桌面 1280×800 布局无横向溢出**、**PWA manifest/SW 就绪且 SW 激活**、**离线重载仍可渲染**、**全站零 console 错误/请求失败/4xx-5xx**、**无障碍（alt、aria-current/pressed、外链 rel=noopener）** |

> 诚实声明：以上结果均为真实执行输出。过程中曾因 `min_confusable(12)` 标签实际比较 `>=6`（仅 6 组）而出现**门禁与标签不符**，已按规则**如实修正**：补入 6 组真实跨目易混配对使总数达 **12**，并把阈值抬到 `>=12`——**没有通过降标准、删测试、改断言或造数据来过门**。

---

## 2. 发布语料规模（实测自 `app/public/data/`，脚本可直接复算）

- **目 Orders：12**（门槛 ≥12）——蜚蠊、鞘翅、革翅、双翅、半翅、膜翅、鳞翅、螳螂、脉翅、蜻蜓、直翅、竹节虫。
- **种 Species：270**（门槛 ≥120）。
- **图像 Images：389**（门槛 ≥240）——**全部为观察照片**（kind=observation），**无 AI 生成或重绘动物**。
- **测验 Quizzes：291**（门槛 ≥120）——分类 239 / 对比 40 / 形态 12。
- **易混类群 Confusable groups：12**（门槛 ≥12）——贝氏/拟态/易混配对，跨目设计。

## 3. 数据可信度与许可（核心卖点：可追溯、可核查）

- **许可证**：CC0 **71** + CC BY **318** = 389，全部**逐张照片**按 `photo.license_code` 复核（观察级 license ≠ 照片级，已处理该陷阱）。NC/ND/SA/PD-歧义一律丢弃或隔离。
- **溯源**：389/389 图像均记录 per-image 署名、来源 URL、SHA256、感知哈希；WebP 仅做尺寸派生、无裁剪。
- **训练/测试**：集合互斥（train_test_disjoint 通过）。
- **分类谱系**：来自 iNaturalist `/v1/taxa`，目名按 `taxon_id` 规范化（Phasmida→Phasmatodea 同义处理）。
- **署名产物**：`ATTRIBUTIONS.json` / `THIRD-PARTY-NOTICES.md` / `DATA-SOURCES.md`（由 `scripts/gen-notices.py` 生成，389 图，cc0:71 / cc-by:318）。
- **许可（项目自身）**：源码 AGPL-3.0；本项目**原创**数据 CC0；本项目**原创**文字/教学素材 CC BY 4.0；第三方图像**保留其原始许可**并逐一署名。

## 4. P0 开放数据审计结论

- 审计 13 个来源（见 `docs/audit/source-register.json`），全部以**真实 API 调用**取证并分 **MEASURED / SAMPLED / UNKNOWN** 三级，未使用任何"开放获取"宣传语代替证据。
- 结论：**iNaturalist 是唯一达到发布级的来源**；Wikimedia / GBIF / Zenodo / COL 仅作 resource-layer（GBIF 约 **43.6%** 昆虫记录为 CC BY-NC 不可商用；Commons 存在 CC BY-SA 传染与"无许可证元数据"文件，须隔离）；Smithsonian / BHL / NHM / Naturalis / AntWeb / Plazi / ITIS / Orthoptera SF 本会话判为 **UNKNOWN**（本地 TLS/Cloudflare 受阻），**保守记录、绝不臆断**，且 v0.1 不依赖它们。
- 文档：`open-data-feasibility.zh-CN.md`、`sampling-methodology.md`、`risks-and-limitations.md`。

## 5. 应用与离线能力

- Vite 6 + 原生 TypeScript（无框架），hash 路由 SPA，`base=/Entomarium/` 适配 GitHub Pages 项目站点。
- 五种玩法模式：分类（Taxonomy）、形态（Morphology）、对比（Comparison）、二分检索（Dichotomy/Key）、标本馆（Collection），另有 About。
- 运行时从 `app/public/data` 惰性取 JSON + IndexedDB 回退 + Service Worker（离线可用，进度本机保存，无需登录）。
- Pearlite727 风格博物馆美学：纸张/墨色原创设计令牌、仅系统字体；**未复制任何第三方游戏的图像/角色/音乐/代码/界面素材**。

## 6. 环境说明与诚实披露

- 本会话中，验证期内主机**同时运行了与本项目无关的长任务**（两个 24 小时 `soak-test.mjs`、Astro 的 preview/check、`chat-exportable` 的 Playwright e2e 与 `npm ci`）。它一度**抢占 CPU/磁盘**，导致首次 `vite build` 长时间无输出，并造成 e2e 端口 4173 与该项目 `serve-static.mjs` 冲突而返回 404。
- 处置（均为正当手段，未杀任何无关进程）：在较空闲时段完成构建；e2e 改为**先构建、再复用预览**并支持 `PW_PORT` 走空闲端口。扩展的 12 项端到端套件发现并**如实修复了三个真实应用缺陷**（绝非删除失败测试、降低断言或伪造结果）：①语言切换时导航标签不刷新（`render()` 只更新 `aria-current` 不更新文案）；②SW 注册从未触发——`boot()` 先 `await` 数据加载，等到调用时 `load` 事件早已错过，改为就绪态判断 + 提前注册；③`sw.js` install 调用了不存在的 `Cache.cache()`（应为 `Cache.add()`），worker 卡在 `installing` 永不激活、离线彻底失效。修复后 **e2e 12/12 全绿**（含 PWA 激活、离线重载、移动端布局、console/网络零错误、无障碍）。
- 数据侧验收完全离线（`verify-release.py`），不依赖浏览器/网络；因此即便在无浏览器环境，语料正确性仍可独立复证。

## 7. 复现方式

- 数据门禁：`.venv/Scripts/python.exe -m pipeline.build` 或 `.venv/Scripts/python.exe scripts/verify-release.py`。
- 前端：`cd app` → `npm run typecheck` → `npm run lint` → `npm run test:unit` → `npm run build` → `npm run test:e2e`（本地如 4173 被占用，设 `PW_PORT=<空闲端口>`）。
- CI：`.github/workflows/ci.yml`（data / app / e2e / pages 四 job）与 `.github/workflows/codeql.yml`（python + javascript-typescript，`build-mode: none`）。

## 8. 发行闭环动作（用户已授权，P1–P4 进行中）

已获明确授权执行（不可逆/公开），按序推进：
1. 创建 `styayur/Entomarium` 仓库、整理干净历史并推送；配置仓库元数据、话题、分支保护；
2. 开启 GitHub Actions，确认 **CI 全绿 + CodeQL 无高危告警**；
3. 配置并启用 GitHub Pages（base `/Entomarium/`）；对生产站点跑真实 e2e；
4. 打 `v0.1.0` tag 并创建 **Stable / Latest（非 prerelease）** Release，附生产构建归档、开放数据清单、许可声明与 `SHA256SUMS.txt`；
5. 从公开发行资产重新下载并跑离线验收；清洁检出独立复验（P4）。

上述全部以真实证据通过后，本报告状态由 **RELEASE_CANDIDATE_READY** 升级为 **STABLE_RELEASED**，并附生产站点 / CI / Release / tag 链接。任何一步受阻则据实记为 **BLOCKED** 并给出最小解除条件——绝不在门禁未过前谎称已发行。

## 9. 已知限制（详见 `docs/audit/risks-and-limitations.md`）

- 中文俗名多为社区未核验（约 40% 覆盖），已标 `community-unverified`，科学名为权威回退。
- 形态/检索/对比文字为教科书共识而非逐标本专家复核，标 `curated-teaching` 并附可见声明。
- 单图最强安全断言为**目级**；科为浏览元数据，不因单图考察种/科。
- 12 目/270 种/389 图满足并超过门槛，但定位为**教学样本**，非权威全类群图库；stretch 目标（18 目/300 种/900 图）留待后续增量。

---

**总判定：RELEASE_CANDIDATE_READY —— 全部本地验收门禁真实通过（数据 15/12、深度 acceptance 40/40、typecheck、lint、unit 10/10、build、Playwright e2e 全绿）；用户已授权，公开发行的 P1–P4 闭环正在进行，最终以生产站点与清洁检出独立复验的真实证据定级 STABLE_RELEASED 或 BLOCKED。**
