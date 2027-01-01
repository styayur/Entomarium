# Entomarium P0 开放数据可行性审计（次级来源）

审计日期：2026-12-26（UTC）
本报告按 `docs/audit/evidence/raw-calls.jsonl` 前 237 条请求统计。仓库保存的是日志、响应片段和汇总，未附完整原始响应。现存日志共 254 行，最后 17 行另含 16 次 GBIF 请求（均为 200）和 1 次 Smithsonian 请求（429）。下文保留原样本数。
结构化证据见 `source-evidence.json`、`source-register.json`、`license-matrix.json`。

**分级说明**：MEASURED＝本次实际取到响应；SAMPLED＝有界抽样（per_page ≤ 20）；
PLATFORM-REPORTED＝站点自述数字，未独立验证；UNKNOWN/BLOCKED＝未能取数，不做任何估算。

统一 User-Agent：`Entomarium/0.1 audit (https://github.com/styayur)`。
未尝试绕过任何访问控制（Cloudflare 质询、403 一律如实记为 BLOCKED）。

---

## 结论速览

| 来源 | API 可达 | 有可再分发媒体 | 许可 | 批量可行 | 判定 |
|---|---|---|---|---|---|
| Wikimedia Commons | 是（200×16） | 是 | 逐文件 CC0/PD/CC-BY/CC-BY-SA | 中 | resource-layer |
| GBIF | 是（200×114） | 部分 | 数据集级 CC0/CC-BY/**CC-BY-NC** | 未确认 | resource-layer |
| Zenodo | 是（200×11） | 少量 | 抽样 cc-by-4.0 17/20 | 好 | allowed |
| Catalogue of Life | 是（200×19） | **无** | 数据集级 `cc by` | 高（名称） | allowed（仅名称） |
| Smithsonian OA | 受限 | 未知 | **API 未返回许可字段** | 未知 | unverified |
| BHL | 否（TLS 失败） | 未知 | 未验证 | 未知 | unverified |
| NHM London | 否（403 CF） | 未知 | 未验证 | 未知 | unverified |
| Naturalis | 否（TLS 失败） | 未知 | 未验证 | 未知 | unverified |
| AntWeb | 否（403 CF） | 未知 | 未验证 | 未知 | unverified |
| Plazi | 部分（GBIF 可达，Plazi 数据集未定位） | 文本为主 | 未验证 | 未知 | unverified |
| ITIS | 不稳定（404/TLS） | 无（仅名称） | 未验证 | 未知 | unverified |
| Orthoptera Species File | 站点在线、未发现所需 API | 未知 | 未验证 | 未知 | unverified |

---

## 1. Wikimedia Commons — MEASURED / SAMPLED

**可达性**：16 次调用全部 HTTP 200，无需密钥。

**许可读取方式（已验证）**：
`action=query&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=LicenseShortName|UsageTerms|AttributionRequired|CCNonCommercial|CCNoDerivs`
逐文件返回 `LicenseShortName`。实测字面值包括 `CC0`、`Public domain`、`CC BY 2.0`、`CC BY 4.0`、
`CC BY-SA 3.0`、`CC BY-SA 4.0`。

**两个关键负面发现**：

1. **存在完全查不到许可的文件。** Coleoptera 抽样中 2/8 个图片文件的 extmetadata 只有
   `['Assessments','Categories','CommonsMetadataExtension','DateTime','ObjectName']`，
   没有 License/UsageTerms/LicenseShortName。去掉 `iiextmetadatafilter` 复查仍为空，
   证明不是过滤参数造成的假象。此类文件必须隔离（quarantine），不可默认为公有领域。
2. **Share-Alike 占比可观。** Coleoptera 样本 6/8 为 CC BY-SA；Diptera 样本 3/10 为 CC BY-SA。
   CC BY-SA 允许商业使用，分发改编作品时须按相同方式共享。首版未设单独处理这类改编的流程，故只将这些文件列为候选。

**规模未被测量**：各目分类的**直属文件数**极小（Mantodea 仅 1 个、Coleoptera 13 个），
但每个目都有 15–62 个子分类承载绝大部分媒体。因此这些数字**不能**当作媒体总量使用。
分页令牌 `cmcontinue` 已确认存在，完整遍历可行但请求量很大。

**搜索接口不可靠**：`list=search` 首次调用直接返回
`cirrussearch-too-busy-error`；改用 `incategory:"Category:Coleoptera" filetype:bitmap`
重试后 HTTP 200 但未给出可用 totalhits。故枚举应以分类树遍历为主。

**12 目标目覆盖（MEASURED，categoryinfo）**：
Hymenoptera 110 文件/46 子分类、Orthoptera 168/45、Diptera 125/49、Hemiptera 108/44、
Blattodea 62/32、Odonata 61/41、Trichoptera 49/46、Thysanoptera 17/15、
Lepidoptera 23/54、Coleoptera 13/62、Ephemeroptera 13/28、Mantodea 1/61。
12 个项目录分类均存在。

## 2. GBIF — MEASURED（含重要陷阱）

**可达性**：119 次调用中 114 次 HTTP 200，无需密钥。
`/organization/search` 返回 400，`/occurrence/download/preview` 不存在（404）。

**陷阱一：`hasMedia` 参数被静默忽略。** 对照实验（Coleoptera, usageKey 1470）：
不加条件 `total=41,682,595`；`hasMedia=true → 41,682,595`；`hasMedia=false → 41,682,595`。
三者完全相同，说明该参数不起作用。若按它统计媒体量会严重虚高。
`mediaType=StillImage` 则确实生效（Coleoptera 降至 9,746,071）。

**媒体量（MEASURED，mediaType=StillImage）**：Lepidoptera 36,746,398、Diptera 11,175,481、
Coleoptera 9,746,071、Hymenoptera 9,230,199、Hemiptera 6,431,295、Odonata 5,309,725、
Orthoptera 2,484,410、Blattodea 218,798、Trichoptera 393,081、Mantodea 415,873、
Thysanoptera 141,577、Ephemeroptera 101,947。
另：Insecta 纲 PRESERVED_SPECIMEN + StillImage = **6,481,484** 条标本影像记录。
注意这些是"带图像标记的出现记录"，不等于已核验、可下载、许可明确的图片数。

**数据集级许可分布（MEASURED，facet 求和与各目总数完全吻合）**：
Insecta 共 348,862,926 条，其中 `CC_BY_4_0` 154,306,931、`CC_BY_NC_4_0` 152,106,658、
`CC0_1_0` 42,449,337 —— 约 **43.6% 处于 NC（非商业）许可**，不可用于商用服务。
（提示：facet 结构为 `{field:'LICENSE',counts:[{name,count}]}`，不是 `key/values`。）

**陷阱二：媒体级许可不可信且与数据集级不一致。** 抽样中同一记录的数据集许可为 CC-BY 4.0，
而其照片 `media[].license` 字面值为
`Copyright by the creator. For license and creator details, see https://nabu-naturgucker-beobachtungen.de/...`
（须另查作者与许可详情）。还出现 `None`（AM、QVMAG 两例）、裸 URL、以及描述串
`CC BY 4.0 (Creative Commons Attribution ...)`。仅凭数据集级许可放行会造成侵权发布。

**重叠风险（MEASURED）**：抽到的 Odonata 媒体记录 publisher 为 **iNaturalist**，
`references=https://www.inaturalist.org/photos/604915234`，许可 `CC BY-NC 4.0`，
所属数据集即 "iNaturalist Research-grade Observations"（CC BY-NC 4.0）。
此例表明两个来源可能重复，且该图有非商业限制。不能据此估计整体重叠比例。

**批量下载**：文档路径为 POST `/occurrence/download/request`；本次未提交导出任务
（会生成长时作业），故批量可行性记为**未确认**。

## 3. Zenodo — MEASURED + SAMPLED

**可达性**：12 次调用 11 次 HTTP 200。可按 `resource_type`/`file_type`/`access_status`/`subject` 聚合，
但**不支持按 license 聚合**（aggregations 中无该键）。

**规模（MEASURED）**：`q=insects` 全类型 225,384 条；其中 `resource_type=image` **9,791** 条；
access_status：open 204,616 / restricted 20,321 / embargoed 447。
`file_type` 聚合显示内容以 html 49,717、pdf 21,591 为主，栅格图仅 png 6,120、jpg 3,781。
→ 大量所谓 image 其实是论文插图/PDF，**可直接抓取的真实昆虫照片远少于标题数字**。

**许可（SAMPLED，n=20 昆虫 image 记录）**：`cc-by-4.0` 17 条、`notspecified` 3 条；
另在 entomology 记录中见到 `cc-by-nc-3.0`。subtype 多为 `figure`（分类学线图/版式图）而非标本照片。
针对 cc0+image 的查询返回 HTTP 200 但 total=0，即**未证实存在 CC0 昆虫图库**。

**许可判断**　逐条核实后，CC BY 材料可按许可要求署名、保留许可链接并注明改动后再分发。首版仍只将 Zenodo 作为候选来源。`notspecified` 与任何 `-nc` 记录均排除。

## 4. Catalogue of Life — MEASURED（纯名称骨干）

**可达性**：良好。注意 `/dataset/COL/...` 返回 404，可用的工作数据集是数字键 **3**
（title "Catalogue of Life", alias COL）。平台侧登记清单总数 65,722（PLATFORM-REPORTED）。

**许可（MEASURED 字面值）**：dataset 3 的 `license` 字段为字符串 **`cc by`**；
`size` = 5,470,051；`modified` = 2026-12-18（维护活跃）。
`size` 是全 kingdom 的**名称用量计数**，既非昆虫物种数也非图片数。

**无媒体（MEASURED）**：nameusage 详情字段为
`[created, createdBy, datasetKey, extinct, id, label, labelHtml, modified, modifiedBy, name, origin, parentId, scrutinizer, scrutinizerDate, status]`
—— 无 media 字段，正文亦不含 image/figure/distribution 提及。COL 只是命名法/分类骨干。

**12 目标目（MEASURED）**：12/12 均可在 dataset 3 检索到（如 Coleoptera id `94yr82YDgAvEAxXwbEeCu`）。
但 `/nameusage/{id}/children` 对所试 id 返回 404，**各目下级计数未测得**，此处不填。

## 5. Smithsonian Open Access — 大部分 UNVERIFIED（重要）

**api_key 是否必需：是（MEASURED）**。不带 key 直接
`403 {"error":{"code":"API_KEY_MISSING","message":"No api_key was supplied..."}}`。

**公共 DEMO_KEY 可用性：能认证但立即限流（MEASURED）**。
带 `api_key=DEMO_KEY` 的请求成功返回 HTTP 200，`q=Insecta` 得 `rowCount: 907976`；
但约 5 次调用后即持续 `429 OVER_RATE_LIMIT`，冷却 60 秒、乃至后台等待 4 分钟后仍为 429。
18 次 Smithsonian 调用中 7 次为 429。

**specimen vs observation 的 dso_type 计数：未取得（UNKNOWN）**。
`facet=dso_type` 与 `facet=contentMode` 均返回 HTTP 200 但 facets 为空对象 `{}`；
换语法重试时全部撞上 429。该项按要求**留空而不估算**。

**许可字段：未在响应中观察到**。样例行字段为
`id,title,unitCode,type,url,content,hash,docSignature,timestamp,lastTimeUpdated,version`，
不含 rights/license。平台宣称的 CC0 在本次 API 响应中**未获证实**，故不作断言。

**另一个必须澄清的点**：`q=Insecta` 命中的行包含 `unitCode: SLA_SRO`（图书馆/期刊论文，
例如一篇古蛾类新分类单元的文章）与 `NMNHENTO`（NMNH 昆虫学）。也就是说 907,976 把
标本与文献混在一起，**绝不能**解读为标本数、物种数或可再分发图像数。

## 6. BHL — BLOCKED

`api.biodiversitylibrary.org/api2/*` 经 Python requests 全部
`SSLError: [SSL: UNEXPECTED_EOF_WHILE_READING]`；改 HTTP 亦 `RemoteDisconnected`；
curl 报 `curl: (35) schannel: failed to receive handshake, SSL/TLS connection failed`。
5 次尝试零响应。**未取到任何数据，因此其扫描本的 CC0/PDM 许可状况记为未验证**，
不接受"多为 CC0"的宣传性说法作为审计结论。

## 7. NHM London（data.nhm.ac.uk）— BLOCKED

`/collections/object/search` 与 `/json/definition` 均为 **HTTP 403**，返回 HTML 而非 JSON，
响应体含 Cloudflare `challenge-platform` 标记（并带 `robots: noindex, nofollow`）。
仅发 2 次请求，未尝试绕过。是否需要注册 token/API 账号方能访问，本次未测试。
（旁证：GBIF 中确有一条 `institutionCode=NHMUK` 的标本影像，数据集许可 `CC0_1_0`，
但其媒体许可写作 CC BY 4.0——门户本身仍不可程序化访问。）

## 8. Naturalis — BLOCKED

`data.naturalis.nl/api/v1/taxonomic-record/search`、`/material-entity/search` 以及站点根目录
全部 TLS 握手失败（requests SSLEOFError；curl 加 `--tlsv1.2` 仍 `HTTP=000`）。
媒体字段设计（`q=Coleoptera AND media.guid:*`）未能执行，许可未验证。
最可能是本地 TLS 栈/出网限制而非服务故障——**列为最高优先级复测项**。

## 9. AntWeb — BLOCKED

`https://www.antweb.org/api.do`（含带参查询）均 **HTTP 403**，页面标题
`Just a moment...`，响应含 `cloudflare`、`cf-ray`、`challenge-platform` 标记。
程序化访问不可用，访问条款无法读取。影响面有限：AntWeb 仅覆盖 Formicidae
（蚁科，隶属于膜翅目下的一个科）。

## 10. Plazi / TreatmentBank — UNVERIFIED

GBIF 本身完全可达，但**未能定位 Plazi 的出版方与数据集**：
`/dataset/search?q=Plazi` 返回的是拼写不同的植物属 *Plazia*（如
"Synopsis of Plazia Ruiz & Pav. (Onoserideae, Asteraceae)"），
`/organization/search?q=Plazi` 返回 400，猜测的 publishingOrg UUID 命中 count=0。
顺带验证：GBIF 的 `datasetKey` 过滤是有效的（某 CHECKLIST 精确返回 0，
而全站未过滤总量 3,922,273,859）。
Plazi 内容以分类修订文本/检索引注为主，本就非摄影图像，其许可按要求记为未验证。

## 11. ITIS — UNSTABLE / BLOCKED

主机可达性不稳定：一次 curl 得到 **HTTP 404**（服务端确有应答，返回 "Not Found" HTML），
随后多次调用转为 `schannel: failed to receive handshake`；Python requests 13 次尝试全部 TLS 失败。
所试 REST 路径（GetTaxonV2 / GetCommonNames / GetHierarchyDownward 的 jaxrs 与 rest/services 两种前缀）
均未取到载荷。**因此 TSN 对 12 目的覆盖情况未经验证**。
另需明确：ITIS 设计上只提供名称，不含媒体，即便可达也无法补充图像层。

## 12. Orthoptera Species File — 站点在线，未发现 API

curl 抓取根路径 **HTTP 200**（服务存活），但 Python requests 对该域 8/8 次 TLS 握手失败；
试探的 `/api/species`、`/Common/QuerySpecies.aspx` 均未返回 JSON。
**未发现公开 API 或批量导出**，许可条款未读取。仅影响 Orthoptera 一目，
其名称可由 GBIF backbone + COL 替代。需人工审阅其条款或向编者申请数据。

---

## 12 个目标昆虫目的覆盖情况

- **GBIF**：12/12 目均解析到 backbone usageKey（EXACT/ACCEPTED），并给出各目出现记录总量、
  StillImage 媒体量与三种许可码的完整分解（见 `license-matrix.json`）。
  注意 `Insecta` 同名异物键 100039524 / 100046684 属于非骨干数据集、出现记录数为 0，
  必须使用 nubKey 216。
- **Wikimedia Commons**：12/12 目均有分类页，直属文件数与子分类数已实测（见第 1 节）。
- **Catalogue of Life**：12/12 目名称可检索；下级计数未测得，故不报告。
- **Zenodo**：subject 聚合中可见 Insecta 72,808、Hymenoptera 19,814、Coleoptera 17,797 标签计数
  （PLATFORM 侧 facet，MEASURED 自响应，但为主题标签命中数而非图像数）。
- 其余来源（Smithsonian、BHL、NHM、Naturalis、AntWeb、Plazi、ITIS、OSF）**未获得目级数据**，
  不作任何推断。

## 三条主要风险

1. **多组样本需要单独核实媒体许可。** GBIF 的 `media[].license` 会出现
   "Copyright by the creator"（数据集却标 CC-BY 4.0）与 `None`；Commons 有文件的
   extmetadata 完全不含许可；Smithsonian 的行里没有许可字段。
   → 必须以"逐媒体核验"为设计前提，凡许可不明者进入 quarantine 通道。
2. **非商业（NC）条款大面积存在，直接冲击"可商用服务"目标。** GBIF 昆虫出现记录约
   43.6% 为 CC BY-NC 4.0，样本中也有来自 iNaturalist 的非商业许可图片。
   Commons 的 CC BY-SA 则涉及改编作品的共享条件。两者需分开处理。
3. **八个来源的复用条件未核实。** BHL、Naturalis、ITIS 为 TLS 握手失败
   （疑似本机 TLS 栈/出网限制），NHM London 与 AntWeb 为 Cloudflare 质询 403，
   OSF 未查到所需 API，Plazi 出版方未定位，Smithsonian 受 DEMO_KEY 限流。
   → 建议换网络环境复测 BHL/Naturalis/ITIS，并为 Smithsonian 申请正式 api_key、
   为 NHM/AntWeb 走正式授权或数据转储渠道后再评估。
