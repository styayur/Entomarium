# Road to Naturalis

研发分支 road/naturalis，ZeroVer。0.10 至 0.14 只作内部里程碑。未过强制验收时保留原正式版本。

## Naturalis II 施工与发行报告 · 2026-12-27 UTC

**BLOCKED**　[PR #23](https://github.com/styayur/Entomarium/pull/23) 保持草稿。内部数据版本仍为 0.10.0。没有冻结 RC、合并、创建 v0.15.0 标签、发行或部署。[正式版 v0.9.0](https://github.com/styayur/Entomarium/releases/tag/v0.9.0) 与[生产馆](https://styayur.github.io/Entomarium/) 保持原状。现场匿名取得的 [manifest](https://styayur.github.io/Entomarium/data/manifest.json) 散列为 `acdc49159ae21c720515be2db90fc9996e580e188dd76a1db486495e6371ec61`。文末保留的旧报告仅代表当时状态。

### 规模与科学口径

以 `scripts/naturalis-growth.py` 对两个 Git 快照和当前数据做相同统计。带图种名按物种级分类单元去重。计入发行目标的物种还要求接受名和稳定标识对齐。研究级是平台的鉴定等级，目级、冲突和未确认条目不补足有效物种数。新入馆影像一条观察只取一张。同一物种的第二次观察只增加观察深度。完整[逐目对照](audit/naturalis/growth-4.json)保留了各自的科、属、接受名、观察和虫态覆盖。

|指标|v0.9.0|恢复点 a33d82c|当前开发数据|v0.15.0 最低目标|
|---|---:|---:|---:|---:|
|带图种名|329|358|1180|—|
|去重且接受名对齐的物种|274|303|1125|1000|
|馆藏影像|828|857|1727|3000|
|独立观察|655|684|1554|—|
|可追溯形态术语|144|159|374|350|
|目|25|25|25|—|
|科|122|134|267|—|
|属|289|314|917|—|
|有阶段注释的种名|193|214|909|—|
|跨虫态的种名|17|17|31|—|
|有性别注释的图|148|158|582|—|
|文献发育顺序|9|9|12|—|
|核过的发育阶段图|22|22|22|—|
|公开地理观察|314|314|915|—|
|生态资料物种|80|80|80|—|
|生态事实|178|178|178|—|
|生态关系|8|8|8|—|
|定位图|188|188|188|—|
|结构标注|275|275|275|—|
|异名记录|1044|1044|1044|—|

自恢复点新增 870 条图像观察，其中 822 条扩充种名，48 条补充独立观察。55 个历史名称待定。1,719 张图为研究级记录，7 张只有目级，1 张物种未确认。CC BY 1,413 张，CC0 314 张，署名和来源字段通过逐图检查。1,044 条异名仅覆盖 199 个种名，无法由此证明全部异名已被发现。883 个种名仅有一次观察，6 张图有复核视角标签。具备成虫检索资格的 512 张约占 29.6%，有定位的 188 张占 10.9%。这些是用途标签和标注覆盖率，不能替代独立鉴定。

[相似度复核](audit/naturalis/similarity-4.json)核验 3,454 个文件散列，筛查 1,490,401 对图和镜像候选，未触发复核阈值。同源全图对缩略图的对照有 1 对超出 dHash 阈值，仍有漏检风险。89 页发现共 6,216 条唯一候选，717 条程序拦截，4,261 条排队。1,238 条进入目检队列，其中本轮已筛 1,224 条，保留 870 条、暂缓 354 条。其余 14 条含 12 条预留样本和 2 条恢复后的候选。5 条网络失败均完成重试。14 组文献虫态检索新增的 111 条候选仍在队列中，97 条为成虫、14 条为其他阶段。

<details><summary>25 个目逐项变化，v0.9.0 → 开发数据</summary>

|目|对齐种|影像|观察|科|属|
|---|---:|---:|---:|---:|---:|
|Blattodea|24 → 72|66 → 116|50 → 100|11 → 14|19 → 56|
|Coleoptera|22 → 67|79 → 127|61 → 109|13 → 21|25 → 67|
|Dermaptera|19 → 64|53 → 101|40 → 88|6 → 9|14 → 45|
|Diptera|24 → 73|74 → 124|55 → 105|12 → 25|26 → 65|
|Embioptera|1 → 6|2 → 9|2 → 9|1 → 3|1 → 4|
|Ephemeroptera|1 → 41|2 → 44|2 → 44|1 → 11|1 → 30|
|Hemiptera|18 → 66|54 → 105|44 → 95|11 → 28|23 → 70|
|Hymenoptera|37 → 83|93 → 140|81 → 128|10 → 13|34 → 63|
|Lepidoptera|38 → 93|98 → 155|83 → 140|13 → 21|42 → 91|
|Mantodea|18 → 64|54 → 103|42 → 91|9 → 17|19 → 48|
|Mecoptera|1 → 40|2 → 44|1 → 43|1 → 6|1 → 11|
|Megaloptera|1 → 14|2 → 18|2 → 18|1 → 2|1 → 10|
|Neuroptera|22 → 58|60 → 98|41 → 79|6 → 9|20 → 47|
|Odonata|22 → 81|59 → 121|53 → 115|7 → 12|17 → 51|
|Orthoptera|17 → 79|51 → 115|41 → 105|5 → 13|18 → 73|
|Phasmatodea|0 → 45|60 → 107|44 → 91|6 → 12|19 → 54|
|Plecoptera|1 → 48|2 → 49|1 → 48|1 → 10|1 → 30|
|Psocodea|1 → 40|2 → 42|1 → 41|1 → 19|1 → 32|
|Raphidioptera|1 → 14|2 → 18|2 → 18|1 → 2|1 → 11|
|Siphonaptera|1 → 3|2 → 5|1 → 4|1 → 2|1 → 3|
|Strepsiptera|1 → 1|2 → 2|1 → 1|1 → 1|1 → 1|
|Thysanoptera|1 → 20|2 → 23|1 → 22|1 → 3|1 → 16|
|Trichoptera|1 → 50|2 → 55|1 → 54|1 → 12|1 → 36|
|Zoraptera|1 → 1|3 → 3|3 → 3|1 → 1|1 → 1|
|Zygentoma|1 → 2|2 → 3|2 → 3|1 → 1|1 → 2|

</details>

### 证据与生产线

- [筛选统计](audit/naturalis/harvest-4.json)记录发现、重试与拦截。[iNaturalist API](https://api.inaturalist.org/v1/docs/)同时检查观察许可和照片许可。作者与作品页逐图见[署名表](../ATTRIBUTIONS.json)。来源 JPEG 的散列对应实际下载的 large 版本。全图和缩略图另列 SHA-256。软件授权不替代第三方数据授权。
- 通过 [GBIF](https://techdocs.gbif.org/en/openapi/) 查询[固定版 Catalogue of Life](https://doi.org/10.48580/dgyy9)，核对接受名、层级、版本与许可。新接口返回的 *Labidura truncata* 与已冻结的 *L. riparia* 异名记录共享标识，保持隔离。*Hemerobius stigma* 也因异名冲突暂缓。冲突和[缩略图判断](audit/naturalis/visual-4.json)保留在案。平台研究级加精确名称匹配仍不能证明图中个体的物种。
- [其他接口试探](audit/naturalis/probes10.jsonl)与[复核指南](SCIENTIFIC-DATA-POLICY.md)分列机构来源、权利边界和复现步骤。GBIF 记录许可不能替代关联媒体许可。BHL 返回 403 后未绕过限制。开放馆藏、Commons、BOLD、EOL 和名称解析服务均未作整库授权处理。未把跨站转载、生成图或多种尺寸当作新观察。
- 本轮按物种稀缺性、学名冲突、已发表发育顺序缺失阶段、性别注释、易混组证据和生态记录排队。SQLite 保留每条任务，分主机限速、退避和重试。429 停止采集。连续网络失败耗尽重试后暂停并保留未处理任务。内容寻址缓存复核原始字节，增量入库重新编码并比较两种文件。原件和敏感响应留在公开树外。独立验收器只读本地冻结文件，日常旧阈值与正式目标分离。
- [术语](../app/public/data/atlas.json)增加了与 [AISM](https://github.com/insect-morphology/aism)、[COLAO](https://obofoundry.org/ontology/colao.html) 的来源绑定，保留本体标识、版本与出处。新增中文释义属教学表述。矩阵区分字符、状态、适用域、推断和出处，参考 [TDWG SDD](https://www.tdwg.org/standards/sdd/) 的分层思路，未宣称实现 SDD XML 交换。

### 鉴定、发育、生态与学习

- 鉴定矩阵 1.2.0 覆盖 12 个成虫代表型，区分实见、文献、变化、未知、不适用和争议。未确认成虫时暂停成虫推理。4 条幼体线索只指向文献阅读。成虫优先比较现有候选中具有相斥文献状态的结构，显示能区分的候选对数和各自的来源。未知、可变状态和生态背景均不作排除依据。支持按任意顺序修订、撤销、查词与定位。保留 8 组科级入口和 12 组易混对照。可靠度不足时拒绝下结论。尚无可靠的通用属种级解算，也没有拟合概率。
- [鉴定基准](../data/review/identification-v1.json)在开发前期 `d078796` 冻结，基线为 `a33d82c`。20 条独立观察和 4 个控制用例通过分割、输入字节和基线校验。冻结观察缺少明确成虫确认，不能用物种标签反推虫态。保留全部困难样本，禁止根据结果补题。按约定仅在 RC 运行完整测量。各级准确性、Top-k、误排、拒绝、观察步数、耗时、解释的独立评价和相对基线的变化均尚无 RC 实测值。
- 文献顺序增加[Noctua pronuba](https://extension.oregonstate.edu/sites/extd8/files/catalog/auto/EM9139.pdf)、[Leptocorisa acuta](https://ask.ifas.ufl.edu/publication/IN1067)与[Aedes albopictus](https://www.cdc.gov/mosquitoes/about/life-cycle-of-Aedes-mosquitoes.html)。适用范围分别见[发育档案](../data/ecology/development.json)。同种独立照片、文献阶段和单个个体连续追踪分别记录。连续个体证据仍为 0。未将观察平台的阶段标签自动编为鉴定题。
- 先按[原始变更表](audit/naturalis/rescreen.json)处理历史 8 条性别或虫态变化，再[复核 1,173 个分类单元、1,472 条观察](audit/naturalis/rescreen-2.json)，照片投影与冻结文件逐字节一致。1,554 条观察中 639 条依许可、敏感性或鉴定状态不公开，915 条公开月份及署名，910 条具有可确定大洲。CC BY 658 条，CC0 257 条，涉及 771 个分类单元。观察点不能代表完整分布或丰度，未公开精确位置。有阶段标签的 1,014 条独立观察中，卵 11、幼虫 20、若虫 71、蛹 4、成虫 900、亚成虫和新羽化各 4。80 种生态资料、178 条事实和 8 条关系沿用原有审查范围。海拔与生境推断、适应因果、国家级公开精度和性二型可靠诊断仍缺充分依据。
- 证据判断练习关联具体标注与出处，支持反馈、复习、进度导出及恢复。自定义训练统一排除练习与测验的测试观察，未见模式同样隔离。5 条迁移题保持独立。记录只反映本机作答，复杂学习模型和学习成效均未作推断。

### 工程验收与可复现材料

|门禁|本轮证据与缺口|
|---|---|
|G1 科学数据|[独立只读验收](audit/naturalis/science-4.json)报告结构和散列错误为 0。影像规模尚差 1,273 张。新增资料待独立原件与来源复核。|
|G2 鉴定|冻结检查通过。未进入 RC，尚无独立评分与解释复核。|
|G3 学习|自定义训练与留出观察隔离已修复，浏览器复验涵盖练习、反馈与档案恢复。未做完整 RC 迁移和学习效果研究。|
|G4 工程与安全|本地 34 项定向 Python 测试通过。新增定向虫态检索后另跑 13 项采集测试通过。分支 [CI 52140391120](https://github.com/styayur/Entomarium/actions/runs/52140391120) 通过应用构建、离线数据检查和 E2E。[CodeQL 52140391124](https://github.com/styayur/Entomarium/actions/runs/52140391124) 的 Python、JavaScript / TypeScript 和 Actions 分析均已通过。未完成 RC 跨版本、断网升级和大规模压力验收。|
|G5 体验|[实操取证](audit/naturalis/walk-6.json)覆盖 13 个 Chromium 场景，包括键盘、冲突证据、生命周期、分布、反馈和恢复。首次三浏览器并发测试有 2 个 WebKit 等待超时，28 项通过。WebKit 串行两轮 12 项和整组并行 30 项复测均通过，超时根因未能稳定复现。axe 4.10.3 未报告违规，颜色对比和正文链接仍需人工判定。移动端为视口和 WebKit 模拟。未实测实体移动设备或屏幕阅读器。|
|G6 数据交换|[JSON-LD](../app/public/api/v1/occurrences.jsonld)采用 Darwin Core 兼容字段。图谱、CSV、JSONL、许可和署名通过离线核验。本地开发包 `entomarium-dev-611cb7225c21-open-data.tar.gz` 两次构建散列相同，解压后 41 个文件逐一复核，SHA-256 为 `b3d3998c9f09c20b0f11c277c004fe95c68fe14dbcf2efcb87f98cb4a7e005db`。v0.15.0 正式附件及其匿名下载未验证。|
|G7 发行|PR 仍为草稿，未收到真实代码和科学数据审查。未合并、打标、上传附件、发布中英文发行说明或部署，无法验证新版本生产升级及发行身份。|

[Pillow 公告 GHSA-rr9w-vmjp-9cg9](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) 查询时无已修复版本。分支移除 Pillow，引入锁定的 imagecodecs 与 NumPy，检查解码、尺寸、历史散列兼容、重编码与离线构建。对分支环境实际安装的 13 个 Python 包运行 pip-audit，对干净安装的前端依赖运行 npm audit，均未报告已知漏洞。主线 Dependabot #18 仍开放。不得以分支审计结果宣称生产已经修复。

本轮保留按需载入、双尺寸图像和现有离线缓存策略。media.json 为 3,517,381 字节，全图与缩略图分别为 161,454,202 与 32,431,644 字节。本地 Vite 构建的主脚本 gzip 后为 76.29 kB。大文件验证、离线换版和实际弱网仍需量化。现有公开地理精度只支持洲、月，未引入 H3。没有支持引入 WebAssembly 或使用未校准概率的实测证据。

### 定向复核与截图

[后续隔离记录](audit/naturalis/followup-17.json)单独记录数据提交后的 14 条未成熟阶段候选。7 张触发相似度拦截，另外 7 张与网络恢复后的 2 张均核读过渲染图，全部保留在隔离区。其中两笔 *Noctua pronuba* 卵块观察来自同一观察者，附着物形态相似，不能认定彼此独立。两笔 *Aedes albopictus* 记录也可能存在关联。卵和幼体都需要进一步核实种级鉴定依据。这些记录对馆藏数字贡献为 0。队列还有 4,247 条待处理，候选来源未耗尽。

第二轮截图在每个场景中滚动至页首，避免整页截图的悬浮导航遮挡正文。[场景、图号及散列](audit/naturalis/screens-17.json)与本地 `data/cache/walk-nat6/` 对应。重点包括 `13-contrast.png` 的候选比较、`03-cycle.png` 的阶段比较、`04-distribution.png` 的采样说明、`09-mobile.png` 的移动视口和 `12-evidence-exercise.png` 的证据判断。图片仍按所列署名与许可使用。

### 复核与恢复

- [检查点](audit/naturalis/checkpoint.json)的 currentCommit 锚定被测代码与数据提交，之后的文档提交记录验收证据。[SHA-256](audit/naturalis/SHA256SUMS.txt)基于 Git 文件内容，包含数据清单、基准、锁文件和关键凭据。逐图散列在 [ATTRIBUTIONS.json](../ATTRIBUTIONS.json) 与 [media.json](../app/public/data/media.json) 中。
- 在对应提交执行 `python scripts/snapshot-open.py data/cache/open-check`，输出路径应为空且未创建。该开发包包含数据、许可和离线校验工具，不含照片二进制。浏览器图片保留原作者权利。用 `python -I -S -B scripts/review-naturalis.py data/cache/naturalis-review.html` 生成逐图复核页，批注文件不会自动批准任何记录。
- 恢复时先核对 [采集队列](audit/naturalis/harvest-4.json)和[隔离判断](audit/naturalis/visual-4.json)。按[规程](SCIENTIFIC-DATA-POLICY.md)重新生成覆盖队列，优先处理记录少的目、同种独立观察、已发表但缺图的虫态与缺少定位的易混组。检查原件、权利和证据适用范围后再更新清单。独立审查人需在当前 PR 明确审查提交、依据、反例和范围。所有门禁仍按原要求执行。

---

## 旧检查点与历史记录

## P0 冻结与缺口

2026-12-27，main、本地与 v0.9.0 解引用均为 ceebd580b13b396742fae366a9c69842ca84b0d9。Latest 为 [v0.9.0](https://github.com/styayur/Entomarium/releases/tag/v0.9.0)，附件 5 个。[Pages 8878193536](https://github.com/styayur/Entomarium/actions/runs/52085304546/job/161052865002) 成功，匿名读取 data/manifest.json 与本地 SHA-256 均为 acdc49159ae21c720515be2db90fc9996e580e188dd76a1db486495e6371ec61。开放依赖 PR #1、2、3、4、6、9、10 保持独立。用 git worktree add --detach ../entomarium-p0 ceebd58 复现。data 树 9f5dfc0b97aaf2150634f45fb938770b037e4e83，app/public 树 4e4dc6cabbd6e263b2bc9159dd5e4a4852cf24ab。

|内部目标|基线实测与缺口|施工与复验|
|---|---|---|
|Expansion|329 种，828 图，655 观察，144 术语。距目标 671 种、2172 图、206 术语。25 个已配置目中 13 个仅有 2–3 图|优先稀缺目，复核来源、双散列与撤回。单独交换层|
|Diagnosis|种级可用成虫图 509 张，267 种。188 张有定位，151 种。12 目固定顺序，8 组科键|自由选字符，保留未知，显示证据边界|
|Metamorphosis|9 份有文献的顺序，22 张核对过的阶段图。339 张有虫态注释的种级图，265 条观察，193 种|独立观察按观察号合并，禁止推断个体|
|Biogeography|314 条公开洲/月，80 种生态资料|沿用隐私投影，区分文献与采样|
|Cognition|449 条练习，既有观察隔离、间隔表与本地备份|冻结题源，按知识点诊断与复习|
|Naturalis|图谱 5004 节点、9904 边。API v1。首载 media.json 约 1.67 MB，图像约 97 MB|保留摘要验证与限额缓存，三浏览器、离线、迁移及发行身份复核|

沿用 D1–D19。管线 intake → build → graph → verify-open 不使用缓存作发行依据。学习数据与版本快照分离。发现检索文案仍写 24 个目和 7 个科级入口，多视图重复创建元素、检索线性扫描、弹窗只监听 Escape。npm audit 初检 0。首次 intake_stage --recheck 在照片 777595664 发现源变化，需全量差异排查。自动复查不构成专家审核。

恢复时查看 git log、docs/audit/naturalis 与本地 data/cache，先核对来源变化，再运行离线复建和 CI。保留失败日志，禁止把候选视为入馆。

## 施工报告 · 内部快照 0.10.0

状态 **BLOCKED**。这是 [PR #23](https://github.com/styayur/Entomarium/pull/23) 的开发数据，未进入 v0.15.0 RC。除明确列为现场查询的项目外，以下验收针对本地构建。完整数字见[机器可读检查点](audit/naturalis/checkpoint.json)。

|里程碑|本轮有证据的结果|未解决的边界|
|---|---|---|
|Expansion|[第一批](audit/naturalis/collection.json)与[第二批](audit/naturalis/collection-2.json)各查 25 个目，共 47 个候选，代理逐张查看缩略图，排除 18 个，收录 29 种各一条独立观察。总量 358 种、857 张图、684 条观察、159 个术语。CC0 182 张，CC BY 675 张。|距目标分别差 642 种、2143 张图、191 个术语。只计 25 个已配置目。新图限馆藏，全部暂扣地理信息，未增加成虫鉴定题。|
|Diagnosis|12 目可任选起始结构，保留看不见、不确定、支持和排除路径。检索术语定义、同物异名。工作台有七个经影像散列绑定的视角或结构入口。|沿用 8 组科级及代表性属级对照。腹面例图足折叠，不作成虫检索。275 个定位、188 张标注图未增加。未获外部专家鉴定。|
|Metamorphosis|360 张图合并成 286 条独立虫态观察，覆盖 214 种，其中 17 种有多个虫态。按记录、阶段、性别并排观察。新增异色瓢虫蛹色斑、成虫温度响应与季节性种群比较。|文献阶段序列 9 种，已核阶段图 22 张，单一个体连续跟踪 0 条。其余 197 种注释档案仅见一个阶段。|
|Biogeography|314 条脱敏观察可按洲选择并查看物种和月份。关联文献与种间关系。新增与观察许可绑定的 JSON-LD。|保留 80 种生态资料与 8 条关系。未建立全球群落、海拔与气候图层。零样本不等于缺失。|
|Cognition|按不同任务的末次回答统计概念错误，给相同概念的新图和进阶推理加权。配置、近 30 次练习、收藏、答题和已见记录可移植。冻结五条互不重复的观察，锁定图像和完整题面。|保留题与常规题、训练集、生态和分类配图核对。公开图库仍可浏览，迁移练习排除本机已见观察。无法验证跨设备的陌生度，不能据此推断学习成效。|
|Naturalis|改进搜索、弹窗键盘焦点、筛选播报、跨页导航和备份故障恢复。沿用版本化缓存和 API v1。|内部检查未替代正式发行验收。未合并、打标签、发布附件或部署生产。|

### 科学依据与取舍

- [来源复核](audit/naturalis/recheck.json)覆盖基线 828 个图号，首次遇到 777595664 时失败。全量续查仅见 8 条新增性别或阶段标注。保留带日期的原值，尚未将变更并入地理筛查快照。远端元数据复核没有重新下载全部来源字节。[入馆凭据](../data/intake/naturalis.json)与[COL 对齐](../data/taxonomy/col-evidence-naturalis.json)记录新批次。原图衍生、许可、署名和双散列走原有门禁。跨源候选没有直接入馆。[来源实测](audit/naturalis/probes10.jsonl)中 BHL 访问为 403，其他机构许可不推及每张影像。
- 新增 15 个描述词参考[内布拉斯加大学博物馆术语表](https://unsm-ento.unl.edu/Guide/Guide-introduction/key%20tools/Glossary/Glossary.html)，中文为编辑译名。异色瓢虫资料分别来自[野外季节比较](https://www.nature.com/articles/hdy1992129)、[鞘翅斑纹可塑性](https://doi.org/10.1111/j.1420-9101.2010.02043.x)和[蛹色素研究](https://pubmed.ncbi.nlm.nih.gov/33063466/)。不对照片追认色型、发育温度或季节。
- [多入口检索](https://www.delta-intkey.com/www/interactivekeys.pdf)允许跳过遮挡字符。目前每条目级规则仅支持一种代表型，另 11 个状态未知。即便假定互斥且等先验，12 个二分问题也同为 0.414 bit。没有证据写入 11 个负例，故保留自主选取，不输出概率或物种结论。
- [实验](audit/naturalis/bench-2.json)可用 node scripts/naturalis-bench.mjs 重跑。每组十个查询，七轮中位数。3000 条重复行约 71.5 ms 降到 3.8 ms，10000 条约 185.4 ms 降到 8.1 ms。仅反映重复扫描与预拼接字符串的差异，不等同于一万种真实馆藏。先用内存索引，未引入 Worker 或 Wasm。图像沿用按需加载，服务工作线程留存核心样本和有界的近期图像。
- [交换格式](OPEN-DATA.zh-CN.md)复用 Darwin Core 和本地 JSON-LD 上下文。314 条记录不带坐标，不推算 [H3](https://h3geo.org/docs/api/indexing/) 单元。继续使用有假说来源的拓扑和最近共同祖先路径，不拟合枝长。未采用 [FSRS](https://github.com/open-spaced-repetition) 参数拟合，当前仅存末次时间、成败和连续正确次数，缺少完整的回忆间隔与分级评分。复习沿用 1、3、7、14、30 天表。
- 现有感知散列是 64 位亮度均值指纹，配合原始字节 SHA-256 与衍生图散列筛查。[分层抽样](audit/naturalis/sample-2.json)使用基线提交作种子，在两个许可与四种用途的组合中各查看一张。仅为代理复核，不能排除未命中的近重复或物种误判。

### 回归与恢复

首次 Python 123 项中有一处新增 jpeg 后缀凭据遗漏。[原记录](audit/naturalis/python-1.txt)保留，加入批次凭据比对后先通过 124 项，再增加工作台和撤回传播验证。[首次独立验收](audit/naturalis/dev-acceptance.json)为 69/70，遗漏新资源。按版本扩展严格清单，并新增地理字段和署名核对。[末批独立复验](audit/naturalis/batch2.json)为 71/71，[原有门禁](audit/naturalis/verify-3.txt)为 25/25。

[浏览器逐项历史](audit/naturalis/browsers.json)保留六轮。第一轮 171 项通过。第二轮在禁用存储时，新增配置读取导致三个导出用例超时，已恢复内存导出。第三轮与上轮共用预览端口，服务退出后 156 项失败，第四轮独立端口 171 项通过。第五轮新增视角选择器，390 像素宽度下三个比较用例失败，限制选择框宽度后定向 3/3、全量 174/174。Chromium、Firefox 和 WebKit 各 58 项。

[桌面](audit/naturalis/desktop-2.json)及[移动视口](audit/naturalis/mobile-2.json)各测三次，Chromium 本地无节流，LCP 分别为 252–464 ms、268–332 ms，CLS 均为 0。最大交互事件时长 16 ms，仅为实验代理指标。未做真实设备或屏幕阅读器人工认证。[学习路径](audit/naturalis/walk-3.json)含九张本地截图摘要，保留原图许可，未将截图作为开放媒体重新发布。

按 CI 工作流运行构建与单测，另在 app 目录运行 node naturalis-check.mjs 新目录名，生成浏览器路径及实际截图。复核变化后才能更新 data/review/corpus.lock.json。当前依赖安全告警见 [Pillow 公告](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9)和 [Python 审计](audit/naturalis/python-audit.json)。未检出项目调用 ImageMath，审计没有列出修复版本。保留告警，不豁免。npm 审计未检出漏洞。

### 补充复核 · 2026-12-27

[第三批续采](audit/naturalis/collection-3.json)首轮有 19 个目连接中断，续采后 25 个目均有查询凭据。代理查看新增 23 张缩略图，15 张因遮挡、个体混杂或细节不足等原因暂缓，8 张排入大图复核。未计入本次冻结数据。累计三批 70 张候选，29 张入馆。

[全库在线复查](audit/naturalis/live-intake.json)核对 390 条分类记录、684 条观察、857 个照片号。[受影响的引用](audit/naturalis/annotation-impact.json)仍限于先前 8 张图的性别或阶段标注，没有将新增注释追认为逐图确认。另用 774 份本地历史文件和 [83 份重新下载的 large 图](audit/naturalis/refetch.json)核验[全部来源文件](audit/naturalis/originals.json)的 SHA-256、尺寸和均值散列。未对所有文件做实时重下载。

从根目录运行 python scripts/naturalis-similarity.py 可复现[补充实验](audit/naturalis/similarity.json)。1714 个 WebP 的散列与凭据一致。以同一照片的缩略版作正对照，857 对的水平差分散列汉明距离均不超过 5。全库 366796 对不同图号按原均值散列距离 ≤8 或补充差分散列距离 ≤6 筛查，差分法另测水平、垂直反射，均未命中。该对照仅测缩放压缩，无法给出不同裁切、连拍或同一次观察的独立性保证。

[无障碍复验](audit/naturalis/accessibility.json)使用隔离安装的 axe-core 4.10.3，在 app 下执行 node naturalis-check.mjs 新目录名 本地axe.min.js路径。9 个 Chromium 场景首次发现 11 个行内链接只依赖颜色、1 个生态资料折叠控件受吸顶导航遮挡。第一轮样式修正后仍有 1 个目标受遮挡，增加滚动留白与控件间距后连续三轮未再报告违规。颜色对比和部分链接仍有工具无法判定的节点，需人工检查。第七轮三浏览器 [174 项复验](audit/naturalis/browsers.json)全部通过。[新截图摘要](audit/naturalis/walk-4.json)对应修复后页面，保留前次记录。
