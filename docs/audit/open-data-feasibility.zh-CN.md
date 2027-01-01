# 公开数据可行性审计 · 综合报告

Entomarium v0.1.0 — Specimen ｜ P0 开放数据可行性审计
生成日期：2026-12-26 ｜ 审计范围：昆虫分类教学所需的图像、名称与分类骨架
配套机器可读结论：`source-register.json`、`license-matrix.json`、`taxonomic-coverage.json`、`media-coverage.json`、`source-evidence.json`

---

## 1. 执行摘要

- **唯一达到"可发布(release)"级别的来源是 iNaturalist。** 本次发布语料中的全部 389 张图像都来自 iNaturalist 的 research-grade 观察记录，且按**照片级** `license_code` 逐张复核为 CC0 或 CC BY。其余来源或只提供名称骨架，或有额外的许可条件，或在当时未能核实访问与复用条件。
- **其余来源按处置分层登记，不进入发布语料：**
  - `resource-layer`（可作补充层，需逐条核验）：Wikimedia Commons、GBIF、Zenodo、Catalogue of Life。
  - `unverified`（本次未能取证，保留待复测）：Smithsonian Open Access、BHL、NHM London、Naturalis、AntWeb、Plazi、ITIS、Orthoptera Species File。
- **没有一项结论来自来源的"开放获取"宣传语。** 所有数字要么是在本会话中对真实 API 的直接测量（MEASURED），要么是小样本抽查（SAMPLED），要么明确标注为 UNKNOWN。

> 该次调查只评估来源和数量门槛。正式发布结果见[首发复验报告](../RELEASE-VERIFICATION.zh-CN.md)。

---

## 2. 评估方法与分级

| 等级 | 含义 | 判据 |
|---|---|---|
| MEASURED | 直接测量 | 本会话对真实 API 端点发起并被 2xx 响应的调用，取其返回字段计数/字面量 |
| SAMPLED | 小样本抽查 | 对有限条目（如 n=8/10/15/20）逐条读取字段，不外推总体 |
| UNKNOWN | 未取证 | 握手失败 / 速率受限 / 无授权 / 端点不存在，未能获得可用响应体 |

原汇总把 254 次调用归给 iNaturalist。现存 `evidence/raw-calls.jsonl` 的 254 行均为次级来源，不能证明该主源的请求次数。前 237 行包括 GBIF 119 次、Zenodo 12 次和 Wikimedia 16 次，末尾另有 GBIF 16 次及 Smithsonian 1 次。下表的 GBIF 统计沿用前 237 行的口径，详见[次级来源报告](secondary-sources.zh-CN.md)。

分级判定见 `license-matrix.json._method`，逐源记录见 `source-register.json`。

---

## 3. 逐源结论一览

| # | 来源 | 可访问性 | 批量可行性 | 许可证模型 | 再分发判定 | 置信 |
|---|---|---|---|---|---|---|
| 1 | **iNaturalist** | GOOD（读接口无需 key，调用数待核） | HIGH（游标分页 + 尺寸变体） | **照片级** license_code（CC0/CC BY 及 NC/ND/SA 变体） | **allowed — v0.1 唯一发布源** | high |
| 2 | Wikimedia Commons | GOOD（16/16 = 200） | MODERATE（逐批 imageinfo；量未测） | 每文件 CC0/PD/CC BY/CC BY-SA，部分**无许可证元数据** | resource-layer | high |
| 3 | Smithsonian Open Access | PARTIAL/BLOCKED（DEMO_KEY ~5 次后 429） | UNVERIFIED | 采样行**未出现许可证字段**；平台 CC0 声明未证实 | unverified | low |
| 4 | GBIF | EXCELLENT（114/119 = 200） | 未确认（未触发 download 作业） | 数据集级 CC0/CC BY/CC BY-NC；媒体级 license **不可靠** | resource-layer | high |
| 5 | Catalogue of Life | GOOD（dataset key=3） | HIGH（名称骨架） | 数据集级 "cc by"；**零媒体** | allowed（仅名称） | high |
| 6 | BHL | BLOCKED（TLS 握手失败，0 响应） | UNKNOWN | 未取证 | unverified | low |
| 7 | NHM London 数据门户 | BLOCKED（403 Cloudflare 质询） | UNKNOWN | 未取证 | unverified | low |
| 8 | Naturalis | BLOCKED（含站点根 TLS 失败） | UNKNOWN | 未取证 | unverified | low |
| 9 | AntWeb | BLOCKED（403 Cloudflare） | 不可行 | 未取证 | unverified | medium |
| 10 | Plazi / TreatmentBank | PARTIAL（经 GBIF，发布者无法定位） | UNKNOWN | 未取证 | unverified | low |
| 11 | ITIS | UNSTABLE/BLOCKED（路径 404 + TLS 失败） | UNKNOWN | 未取证 | unverified | low |
| 12 | Orthoptera Species File | 站点可访问，未发现所需 API | 未建立 | 未取证 | unverified | low |
| 13 | Zenodo | GOOD（11/12 = 200） | GOOD（open-access 过滤 + 直链） | 每记录许可；样本 cc-by-4.0 17/20、notspecified 3/20 | resource-layer | medium-high |

---

## 4. 许可证矩阵要点

- **GBIF（MEASURED）：** Insecta 共 348,862,926 条 occurrence，其中 **CC_BY_NC_4_0 占 43.6%**（152,106,658）——近半数不可商用。且 `media[].license` 字面量混乱（含纯文案、裸 URL、`None`），`hasMedia=true/false` **被 API 静默忽略**（Coleoptera 恒返回未过滤总数 41,682,595），只有 `mediaType` 过滤有效。有一条抽样 StillImage 媒体可追溯到 iNaturalist 的 **CC BY-NC 4.0**，与主源重复且不增加可商用图像。→ 判定为 resource-layer，不作发布源。
- **Wikimedia Commons（SAMPLED）** 原汇总写为 7/15 采用 CC BY-SA、2/15 缺少许可字段。两个分目样本的口径不同。[鞘翅目](evidence/wikimedia-summary2.json)8 张中有 6 张采用 CC BY-SA、2 张缺少许可字段。[双翅目](evidence/wikimedia-orders.json)10 张中有 3 张采用 CC BY-SA。许可矩阵中的合计与分项不符，复核时请分别引用两批数据。首版没有为改编作品另设相同方式共享的分发流程，故未采用这类文件。缺证文件也不进入首版。
- **iNaturalist（MEASURED，发布源）：** 服务端粗过滤 `photo_license=cc0,cc-by` 后，**逐张照片再核验** `license_code ∈ {cc0, cc-by}`，非白名单（NC/ND/SA/PD-歧义）一律丢弃或隔离。最终 389 张：**CC0 71 / CC BY 318**，每张记录 per-image 归属、来源 URL 与 SHA256。
- **Zenodo：** `cc0 + image` 查询 total=0，未证实存在可发布的 CC0 昆虫图像集；`notspecified`（~15%）无再授权，须排除。

---

## 5. 分类与图像覆盖（实测，来自已入库语料）

方法：`taxonomic-coverage.json` 与 `media-coverage.json` 由脚本直接从 `app/public/data/` 已提交数据测量，非估算。

- **目（orders）：12 / 门槛 ≥12**（Blattodea、Coleoptera、Dermaptera、Diptera、Hemiptera、Hymenoptera、Lepidoptera、Mantodea、Neuroptera、Odonata、Orthoptera、Phasmatodea）。
- **种（species）：270 / 门槛 ≥120**（其中膜翅目 38 种、鳞翅目 39 种）。
- **图像：389 / 门槛 ≥240**；**全部 kind=observation**，无 AI 生成或重绘动物。
- **测验：291 / 门槛 ≥120**（taxonomy 239、comparison 40、morphology 12）。
- **易混类群：12 / 门槛 ≥12**（拟态/易混配对，跨目设计）。
- 完整性：SHA256 记录 389/389；感知哈希 389/389；WebP 派生无裁剪。

---

## 6. 关键风险与限制

详见 `risks-and-limitations.md`。要点：主源单点依赖（iNaturalist 社区鉴定）、中文名多为社区未核验（约 40% 覆盖，已标 `community-unverified`）、形态/检索/对比文本为教科书共识而非逐标本专家复核（标 `curated-teaching` 并可见声明）、受阻源为环境侧 TLS/Cloudflare 问题需换环境复测。

---

## 7. 证据索引

- 逐源记录：`docs/audit/source-register.json`（13 条）
- 许可矩阵：`docs/audit/license-matrix.json`（14 键，含 MEASURED/SAMPLED/UNKNOWN 标注）
- 抽样原始留痕：`docs/audit/evidence/`（gbif-summary*、wikimedia-*、smithsonian-*、zenodo-*、col-*、museum-sources-summary 等）。逐项取证摘要见 [source-evidence.json](source-evidence.json)。
- 采集实现：`pipeline/inat.py`、`pipeline/licensing/rules.py`
- 发布语料测量：[v0.1.0 构建清单](https://github.com/styayur/Entomarium/blob/v0.1.0/app/public/data/manifest.json)
