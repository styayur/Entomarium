# Entomarium v0.1.0 — Specimen · 发行独立复验报告

生成日期：2026-12-26 ｜ 复验结论：**STABLE_RELEASED（正式发行）**
被复验对象：Git tag `v0.1.0` → 提交 `6d523211dcc692c093a97d798666dba9be732870`

> 本报告全部数据来自**真实执行**，绑定到产生它的源提交，非沿用旧候选或他处结果。
> 任何未实测项均如实标注，不推断为通过。

---

## 0. 结论

`v0.1.0 — Specimen` 已完成公开发行的全部闭环：公开仓库、CI/CodeQL 远程全绿、
GitHub Pages 生产部署、生产站点端到端复验、Stable/Latest Release 与发行资产、
公开资产重新下载并离线验收、以及**在清洁环境中重新检出该 tag 的独立复验**。
所有门禁均以真实证据通过，故状态定为 **STABLE_RELEASED**。

---

## 1. 发行物与链接

| 对象 | 链接 |
|------|------|
| 公开仓库 | https://github.com/styayur/Entomarium |
| 生产站点（Pages，子路径 `/Entomarium/`） | https://styayur.github.io/Entomarium/ |
| Stable Release（非 prerelease、非 draft） | https://github.com/styayur/Entomarium/releases/tag/v0.1.0 |
| Git tag | `v0.1.0`（annotated）→ `6d52321` |
| 源码归档（GitHub 自动生成） | https://api.github.com/repos/styayur/Entomarium/tarball/v0.1.0 |

Release 公开资产（SHA256 见 §4）：
`entomarium-v0.1.0-dist.tar.gz` · `entomarium-v0.1.0-open-data.tar.gz` ·
`entomarium-v0.1.0-licenses.tar.gz` · `entomarium-v0.1.0-acceptance.json` · `SHA256SUMS.txt`

---

## 2. 清洁检出独立复验（P4 核心）

方法：从**已公开发布的 tag** 全新克隆到独立目录（不依赖原施工机的工作树、未提交
文件或构建缓存），在克隆内重跑全部数据门禁与前端门禁。

- 克隆恒等：`git clone --branch v0.1.0 --depth 1` → `describe` = `v0.1.0`，`rev-parse HEAD` = `6d52321`，`ls-files` = 930。
- 数据门禁（脚本以 `__file__` 定位克隆根目录，验证的是克隆自带语料）：
  - `verify-release.py` → **HARD-GATE: PASS**（exit 0）
  - `acceptance.py --label v0.1.0-clean-checkout` → **40/40 checks PASS**（exit 0）
- 前端门禁（Node v26.14.0 / npm 11.21.3，克隆内 `npm ci` 全新装）：
  - `npm ci` exit 0 · `tsc --noEmit` exit 0 · `eslint` exit 0
  - Vitest 单元测试 **10/10** · `vite build` ✓ built · Playwright Chromium 安装 exit 0
  - Playwright e2e（预览端口 4191）**12/12 PASS**（exit 0）
- 落盘机器可读证据：`docs/audit/acceptance-clean-checkout.json`（overall PASS）。

> 说明：首轮清洁复验中一次 npm 步骤因脚本漏设 Node PATH 而整体失败（数据门禁仍过）；
> 已如实补跑并记录，非以失败结果充数。

## 3. 生产环境复验（P2/P3）

- 远程 CI（run `51962968010`，headSha `6d52321`）四 job 全 `success`：
  Data gates · App(typecheck·lint·unit·build) · E2E(Playwright) · Deploy GitHub Pages。
- 远程 CodeQL（Python + JavaScript/TypeScript）：`success`。
- Pages 资源加载（生产 URL 实测 HTTP 状态）：
  `/` 200 · `/sw.js` 200 · `/manifest.webmanifest` 200 · `/data/manifest.json` 200 ·
  哈希 JS 200 `application/javascript` · 哈希 CSS 200 `text/css` · `favicon.svg` 200 ·
  样例缩略图 200 `image/webp`；`index.html` 引用 `/Entomarium/assets/...`（子路径正确）。
- 生产站点端到端：以 `PW_BASE_URL=https://styayur.github.io/Entomarium/` 跑**同一 12 项
  Playwright 套件 → 12/12 PASS**（含 SW 激活、离线重载、移动/桌面布局、零 console/网络错误、无障碍）。

## 4. 公开资产重新下载与离线验收（P3）

- `gh release download v0.1.0` 取得全部 5 件公开资产。
- 对**已发布的** `SHA256SUMS.txt` 执行 `sha256sum -c` → dist / open-data / licenses /
  acceptance 四件均 **OK**。
- 解包 `dist`：`index.html`/`sw.js`/`manifest.webmanifest`/`assets/`/`data/`；
  重下载清单：`version 0.1.0`、orders 12、species 270、species_taxa 271、media 389、
  quizzes 291、confusable_groups 12；`full=389 thumbs=389`。
- 以重下载语料跑离线 `acceptance.py`（`--data dist/data --assets dist`）→ **40/40 PASS**。
- 落盘证据：`docs/audit/acceptance-redownload.json`、`docs/audit/release-v0.1.0-SHA256SUMS.txt`。

SHA256（发布资产，与 `SHA256SUMS.txt` 一致）：
```
fcb94fa63fddb4453740893a3c9827e682a156246de4273fa372d79ad87c9c15  entomarium-v0.1.0-dist.tar.gz
e7577ccd20ef98bce6c5bade66ec0b3d4f15b5c5bc286d9c28158f8b143625ae  entomarium-v0.1.0-open-data.tar.gz
b79abfe9b7f8b8cafece79b30c7c0f9969f78de2dd93831d909e67a82976dbb9  entomarium-v0.1.0-licenses.tar.gz
0e28aa0e3df742b02fa78f73af202aae5154a9dfcc1beb9462a827a1b518f6af  entomarium-v0.1.0-acceptance.json
```

## 5. 版本一致性核对

| 面 | 取值 | 说明 |
|----|------|------|
| 数据清单 version | `0.1.0` | 提交语料 + 生产 + 重下载一致 |
| Git tag | `v0.1.0` → `6d52321` | annotated |
| 默认分支 main | `6d52321` | 与 tag 同点（发行后新增的仅为文档提交，不改 app/dist/data） |
| Release target | `v0.1.0` | Stable、Latest、非 prerelease、非 draft |
| CI headSha | `6d52321` | 四 job 全绿 |
| Pages 部署 | 由 CI（`6d52321`）产出 | 生产 URL 实测 200 + 资源齐 |

## 6. 本会话真实修复（非降标准换绿）

1. **语言切换不刷新导航文案**：`render()` 只更新 `aria-current` 不更新标签 → 修正为同步刷新（D18）。
2. **SW 注册从不触发**：`boot()` 先 `await` 数据加载，调用 `registerSW()` 时 `load` 事件已过 → 改为就绪态判断并提前注册。
3. **`sw.js` 用了不存在的 `Cache.cache()`**：worker 卡 `installing` 永不激活、离线失效 → 改为 `Cache.add()`（D19）。
4. **种数 271 与 270 不一致**：生成器按 `taxon_id` 计数 → 改为按物种名计数（270）并透明发布 `species_taxa`（271）。
5. **混淆组阈值虚标**：标签 `min_confusable(12)` 实际 `>=6` → 补齐 6 组真实 Batesian/易混对并令阈值名副其实（D13）。
以上均为定位—修复—复测—复核闭环，未删失败测试、未降低断言、未伪造结果。

## 7. 已知限制（详见 `docs/audit/risks-and-limitations.md`）

- 中文俗名多为社区贡献，标 `community-unverified`；科学名为权威回退。
- 形态/检索/对比文字为教科书共识，标 `curated-teaching`，附可见声明。
- 单图最强安全断言为**目级**；科为浏览元数据。
- 12 目/270 种/389 图为**教学样本**，非权威全类群图库。
- 二级源（BHL/Naturalis/NHM/ITIS/AntWeb）本会话受出口/TLS/Cloudflare 限制记为
  UNKNOWN，未纳入 v0.1 依赖；换网络需复测。

## 8. v0.2.0 — Morphology 施工建议

- **扩充形态词表**：为 12 目补全定义性/常见非普遍/辅助三层特征矩阵，逐特征绑定证据图。
- **诊断级配图**：按目提供同侧/腹侧/翅脉等关键视角；仍走照片级 CC 许可复核，禁 AI 重绘。
- **完整互动二歧检索**：把现有教学级 key 升级为可回溯、可自检、可导出的多阶检索。
- **数据增量**：向 18 目 / ≥300 种 / ≥900 图推进；保持每图 provenance + 逐图许可复核。
- **工程**：维持 `acceptance.py` 40 项 + `verify-release` 门禁；新增按目的形态完整度门禁；
  复用本次清洁检出 + 公开资产复验 + 生产 e2e 的发行验收脚本。

---

**最终判定：STABLE_RELEASED。** Entomarium v0.1.0 — Specimen 已正式发行、生产可用、
可验证、可复现；证据链绑定 `v0.1.0`/`6d52321`，公开资产经重新下载与离线验收复证。
