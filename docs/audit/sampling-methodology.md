# 抽样方法论 · Sampling Methodology

Entomarium v0.1.0 — Specimen ｜ P0 审计配套 ｜ 2026-12-26

本文记录 v0.1.0 的取证方法。复算首发数据时请使用对应标签。在线接口的响应会随时间变化。

## 1. 分级定义

- **MEASURED（测量）**：对本会话中真实 API 端点发出的、被 2xx 接受的调用，直接采用其返回字段。计数与字面量原样记录，不改写。
- **SAMPLED（抽查）**：对有限条目集合（n 通常为 8/10/15/20）逐条读取字段。样本内计数如实给出；**不将样本比例外推为总体**。
- **UNKNOWN（未取证）**：请求因 TLS 握手失败、Cloudflare 质询、速率限制、缺少授权或端点不存在而**未获得可用响应体**。对应结论一律写 "unverified / unknown"，不以常识补齐。

## 2. 各源取证路径

### iNaturalist（primary，MEASURED）
- 枚举：`GET /v1/observations`，参数 `taxon_id=<Insecta 及目标目>`、`quality_grade=research`、`has_photo=true`、`photo_license=cc0,cc-by`，游标分页。
- 分类谱系：`GET /v1/taxa/:id?all_names=true` 取 ranked lineage 与社区中文名。
- **许可证核验（关键）：** 观察记录级 `license` ≠ 照片级 `license_code`。服务端 `photo_license` 只是粗过滤；**下载前后逐张读取 `photos[].license_code`，仅保留 {cc0, cc-by}**，其余（NC/ND/SA/PD-歧义）丢弃或隔离。按主机节流，遇 429 时依 Retry-After 退避。原报告提到的 254 次调用无法从现存日志核实为 iNaturalist 请求。`evidence/raw-calls.jsonl` 的 254 行均来自其他来源。

### GBIF（MEASURED + SAMPLED）
- 许可分面：`GET /v1/occurrence/search?limit=0&facet=license&taxonKey=<key>`，读 `facets[].counts[{name,count}]`（注意结构是 field/counts，不是 key/values）。Insecta 及各目分面求和与 total 精确对账。
- **陷阱复现：** 显式记录 `hasMedia=true|false` 被服务端忽略（两向都返回未过滤总数）；仅 `mediaType=StillImage` 有效。媒体级 `media[].license` 抽样发现字面量不可靠（文案/裸 URL/描述串/None）。

### Wikimedia Commons（SAMPLED）
- 路由：类目遍历（cmcontinue 分页）而非全文检索——后者偶发 `cirrussearch-too-busy-error`。
- 许可证：`imageinfo` 批量取 `extmetadata.LicenseShortName/UsageTerms/CCNonCommercial/CCNoDerivs`。抽样暴露两类问题：CC BY-SA 对改编作品的相同方式共享要求，以及缺少许可元数据的文件。后者须隔离，不能默认属于公有领域。

### Zenodo（MEASURED + SAMPLED）
- 聚合：`resource_type/file_type/access_status/subject` 可用；**无 license 聚合**，故许可证只能逐记录抽样（n=20）。`cc0 + image` 查询 total=0 作为反例记录，而非声称存在。

### Catalogue of Life / ITIS / BHL / NHM / Naturalis / AntWeb / Plazi / Orthoptera SF
- COL：dataset key=3 元数据 + nameusage detail（证明无媒体字段）。
- 其余来源未能核实复用条件。Plazi 的出版方未能定位，Orthoptera Species File 首页可访问，但未查到所需接口。其他情形包括握手失败、访问质询和限流，保留尝试次数与错误签名（SSLError UNEXPECTED_EOF、Cloudflare `challenge-platform`、HTTP 429 等），判定 UNKNOWN，并列为"换环境优先复测项"。

## 3. 发布语料覆盖的测量法

`taxonomic-coverage.json` 与 `media-coverage.json` 不是外部 API 抽样，而是**由脚本对已提交到 `app/public/data/` 的最终 JSON 直接计数**：目/种/图像/测验/易混类群、逐目分布、许可分桶（cc0/cc-by）、SHA256 与感知哈希覆盖率、资源字节数。`verify-release.py` 复核数量下限等门禁。逐目明细和许可分桶另见 `scripts/audit-consolidate.py`。

## 4. 复现与边界

- 全部真实调用受**按主机节流 + 退避**保护，未做任何无限流压测（遵守"测试中不得无限制请求真实公共 API"）。
- 未绕过任何访问控制：Cloudflare / 403 / 登录墙一律记录为受阻，不做抓取规避。
- 若换网络/环境，BHL、Naturalis、NHM、ITIS、AntWeb 应最先复测——它们的 UNKNOWN 很可能是本地 TLS 栈或出口限制，而非服务端故障。
