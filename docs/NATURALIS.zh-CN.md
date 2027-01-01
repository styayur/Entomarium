# Entomarium v0.15.0 · Naturalis

[馆藏](https://styayur.github.io/Entomarium/#/collection) · [正式发行](https://github.com/styayur/Entomarium/releases/tag/v0.15.0) · [Latest](https://github.com/styayur/Entomarium/releases/latest) · [PR #23](https://github.com/styayur/Entomarium/pull/23) · [主线 CI 与部署](https://github.com/styayur/Entomarium/actions/workflows/ci.yml?query=branch%3Amain) · [前期记录](https://github.com/styayur/Entomarium/blob/38e54bb/docs/NATURALIS.zh-CN.md)

本报告记录 v0.15.0 合并前冻结的产品和验收结果。馆藏和 Latest 链接指向当前版本。复查当时的数据请使用 [v0.15.0 的署名清单](https://github.com/styayur/Entomarium/blob/v0.15.0/ATTRIBUTIONS.json)及同版发行附件。发布后以标签指向的合并提交、同一提交的主线检查、线上数据清单及匿名下载件为准。[机器检查点](audit/naturalis/checkpoint.json)与[审核索引](audit/naturalis/rc-review.json)记录冻结时点，不能代替发行后的实测。

## 如何核对历史记录

- [早期校验清单](audit/naturalis/SHA256SUMS.txt)的 41 个路径以提交 [38e54bb](https://github.com/styayur/Entomarium/tree/38e54bb7db08953636a7df871d49e4abb34bb236) 的仓库根目录为准，覆盖当时的代码、数据和审查记录。请勿用它核验 v0.15.0 附件。
- 复查冻结候选版时，在独立检出的 `v0.15.0` 根目录运行 `python scripts/naturalis-release.py`。脚本会比对该版公开数据清单、审核索引和原始报告的摘要。报告中的相对路径也应在[该标签](https://github.com/styayur/Entomarium/tree/v0.15.0/docs/audit/naturalis)下打开。部分复测涉及尚未提交的开发文件，单凭提交号无法还原。
- 前两次鉴定报告里的通用结果链接现已指向最终数据。复核单次得分和耗时，请从[三次冻结版本对比](audit/naturalis/benchmark-rc.zh-CN.md)中选择同一行的报告与 JSON。

## 影像与科学深度

采用三个可重算快照。[v0.9.0](audit/naturalis/depth-stable.json) 是上一个正式版本，[611cb72](audit/naturalis/depth-baseline.json) 是此次比较的基准快照，[0.15.0](audit/naturalis/depth-current.json) 使用最终公开清单。分母是有照片的种级来源名称。对齐的接受名另计。历史版沿用当时可用的视角与虫态标注，不能把早期未标注理解为图中没有相应特征。

|数据项|v0.9.0|611cb72|v0.15.0|
|---|---:|---:|---:|
|接受名对齐的带图物种|274|1,125|1,125|
|有照片的种级名称|329|1,180|1,180|
|目 / 科 / 属|25 / 122 / 289|25 / 267 / 917|25 / 267 / 917|
|存档照片|828|1,727|3,086|
|独立观察编号|655|1,554|2,913|
|照片 CC0 / CC BY|175 / 653|314 / 1,413|555 / 2,531|
|形态术语 / 热点 / 标注照片|144 / 275 / 188|374 / 275 / 188|374 / 469 / 368|
|生态断言 / 文献生活史|178 / 9|178 / 12|294 / 12|
|公开地理记录|314|915|1,747|
|有双侧证据的对照组 / 分类单元|12 / 24|12 / 24|12 / 24|

[发行复算](audit/naturalis/science-5.json)从 3,086 张中排除 21 张迹证或遮挡图，再排除 5 张仅定到目和 1 张种级身份未决的可见图。**3,059 张**具备许可、署名、物种级研究记录和可见影像，其中 2,925 张对应已对齐的接受名，134 张保留来源分类用法。55 个待对齐种名未计入 1,125。照片均来自 iNaturalist，逐图核对[署名](https://github.com/styayur/Entomarium/blob/v0.15.0/ATTRIBUTIONS.json)、[许可](DATA-LICENSE-POLICY.md)、观察号和下载摘要。照片和观察的许可分别处理。

|覆盖项|v0.9.0|611cb72|v0.15.0|相对基线缺口|
|---|---:|---:|---:|---:|
|多独立观察|249（75.68%）|297（25.17%）|840（71.19%）|883 → 340|
|多方位标签|0|0|449（38.05%）|1,180 → 731|
|有绑定像素及来源的形态标注|151|151|331（28.05%）|1,029 → 849|
|有生境资料|27|27|63（5.34%）|1,153 → 1,117|
|有生态资料|80|80|113（9.58%）|1,100 → 1,067|
|跨虫态|17|31|142（12.03%）|1,149 → 1,038|
|有公开洲级记录|201|768|785（66.53%）|412 → 395|
|落在对照分类范围而无热点|83|286|106|286 → 106|

[逐目、科、属对照表](audit/naturalis/coverage-by-rank.csv)列出三个快照的种名数、可见照片数和多观察种名数。旧版同时计入没有图像证据的分类节点会高估覆盖。对照缺口按每个物种向上查找属、科和目，基线重算得到 286。标注种按照片指向的物种去重，旧估算的 852 个缺口不适用于本口径。正式版相对 v0.9.0 的多观察比例仍低 4.49 个百分点。新增照片集中在原有种名，未扩大对照组数。

### 照片、文献与地区的边界

- 1,984 条独立观察可用于虫态比较，涉及 984 个种名。142 个跨虫态种名中 139 个已对齐接受名。生命周期顺序来自文献。观察号不同不能证明个体不同、连续发育或性二型。性别、虫态、结构不可见与不适用分别记录。
- [欧洲蜻蜓目资料](https://zenodo.org/records/17248816)与[传粉者来源核对](audit/naturalis/independent-science.pollinators.json)产生 116 条限定欧洲和相应虫态的记录。24 种蜻蜓目提供 72 条记录，19 种传粉昆虫提供 44 条。海拔类别保留原编码。寄主或越冬存在反例的 5 条未发布。捕食、寄生和昼夜活动等仍有大量空白。
- [地理复核](audit/naturalis/rescreen-5.json)在撤回争议影像前重新检查 1,177 个分类单元和 2,832 条合资格观察。发布 1,747 条月份记录，1,742 条带洲别。327 组国家或地区汇总覆盖 326 个种名，每组至少两名独立公开观察者。没有逐条国家、坐标或精确日期。采样密度不能代表自然分布。
- 多入口检索限定在典型形态。矩阵载有 48 条成虫、4 条未成熟期状态记录。检索器明确显示支持、冲突、未知以及补拍建议。限定科属对照、蜻蜓目测量区间和种名查找均不提供通用定种能力。目级倾向不能无条件下推到物种。

## 复核与冲突处理

[独立科学报告](audit/naturalis/independent-science.md)和[历史图补查](audit/naturalis/independent-science.legacy.md)记录了独立上下文 AI 的非盲视筛。实际涵盖既有 870 张、本轮 1,990 张候选及其他历史材料。最终存档 3,086 张中，2,354 张仅看图版，612 张另看放大图，120 张直看整图。另在线回查 450 张对应的 412 条观察。随机分层部分为 134 张。全部 6,172 个派生图摘要均经程序核对，未对全馆逐种重鉴。没有人类昆虫学家认证。

[冲突裁决](audit/naturalis/adjudication.md)保留反证及原始意见。本轮 1,359 张入藏、631 张暂缓。对 4,760,155 对影像做[近重复筛查](audit/naturalis/similarity-5.json)，8 对逐项复核后未发现重复。复查 195 处拟增热点，调整 30 处并撤下 1 处。21 张迹证、4 张争议虫态及 3 张成虫资格存疑照片限制用途，另有一张物种争议照片完整撤回。历史八条来源变更已核查。独立复核后源站新增的标签不回填旧快照。待处理和隔离原因保存在[去位置队列](audit/naturalis/queue-5.jsonl)。

## 鉴定成绩

[评分协议](audit/naturalis/evaluation-protocol.zh-CN.md) · [逐例原始结果](audit/naturalis/benchmark-rc.json) · [三次结果及误排分析](audit/naturalis/benchmark-rc.zh-CN.md)

|通用检索|目级全样本命中|Top-1 / 3 / 5|误排|应拒答时拒答|平均步数 / 耗时|
|---|---:|---:|---:|---:|---:|
|原 20 例|0/20|0 / 0 / 0|0/16|7/7|1.55 / 0.0804 ms|
|扩展 160 例|2/160|17 / 23 / 29|2/96|138/138|2.12 / 0.0427 ms|

原流程在旧基准曾答对 3/20。当前流程要求明确成虫证据，原集全部拒答。扩展集仅两次给出暂定目，均与来源一致，158 例拒答。科、属、种均未作答，条件准确率无分母。16 个对照均拒答。扩展集中 75 例有解释，393 项引用和状态对应通过核查。两次误排保留在成绩中。限于虫态和目级均适用、且有至少两项成虫输入的 22 例，首位命中 13 例。不能外推到普通用户或未知物种。评估输入是独立编码的图像性状。扩展集偏向难例。原集 8 例缺少本地 large 原件，保留历史摘要及两个派生版本。

## 工程与发布复核

- [验收矩阵](ACCEPTANCE-MATRIX.md)区分日常回归、合并前门禁和线上复验。[独立代码审查](audit/naturalis/independent-code.md)、[整改复测](audit/naturalis/independent-code-retest.md)和[最终意见](audit/naturalis/independent-code-final.md)均由隔离 AI 完成，未代签 GitHub 审批。
- [工程记录](audit/naturalis/engineering-rc.json)及[独立数据验收](audit/naturalis/acceptance-rc.json)含版本、依赖审计、恢复、构建和测试范围。浏览器 [13 个场景](audit/naturalis/browser-rc.json)记录可访问名称、焦点、对比度补查与截图摘要。[桌面](audit/naturalis/perf-desktop.json)及[移动视口](audit/naturalis/perf-mobile.json)各三次新配置文件。无现场 INP、实体手机或读屏器语音实测。
- [开放数据说明](OPEN-DATA.zh-CN.md)包含匿名下载、内部 SHA-256 清单、Darwin Core 术语与 JSON-LD 的离线校验。当时的生产复核要求比对合并提交、标签、Latest、站点清单与发行附件。[科学纠错](https://github.com/styayur/Entomarium/issues/new)请附来源和字段，不附敏感位置。
