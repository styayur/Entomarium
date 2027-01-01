# 标本与科学资料贡献指南

可以提交新照片、纠正分类、补充双语形态词条或请求更正许可和撤图。[英文入口](../CONTRIBUTING.md)和 GitHub 议题模板面向投稿者。维护者按[科学政策](SCIENTIFIC-DATA-POLICY.md)和[许可政策](DATA-LICENSE-POLICY.md)逐项复核。

## 提交和隔离

公开议题只列公开资料。不要附精确位置、EXIF、原始 API 响应、未授权图片、凭据和私人联系方式。涉及隐私的证明请通过已有的非公开渠道交给维护者。仅有图片编号也可先报告疑点。维护者可以接手查找公开出处。

先按[英文指南](../CONTRIBUTING.md#reproduce-and-verify)安装 Python 依赖并创建缓存目录。把提案保存为 `data/cache/proposal.json`，单个 UTF-8 JSON 对象不超过 32 KiB。所有提案都填整数 `schema_version` 1、`kind` 和 HTTPS 原始出处 `source`。另填下表中相应字段。命令拒绝额外字段、重复 JSON 键、未知类型或投稿人自填的审批结果。

| kind | 额外字段 | 核查方法 |
|---|---|---|
| specimen | observation、photo、taxon、scientific_name、creator、photo_license、observation_license | 前两项为 iNaturalist 正整数编号。taxon 写作 `inat:<分类编号>`，source 写作 `https://www.inaturalist.org/observations/<观察编号>`，将尖括号及其中的文字替换为实际编号。两项许可分别核对后填 `cc-by` 或 `cc0` |
| taxonomy | taxon、rank、current_name、proposal、authority_version、locator、competing_evidence | 当前 ID、等级和学名应与馆内索引一致。列明建议和冲突依据。缺乏对照时保留争议 |
| morphology | trait_id、media_id、full_sha256、x、y、r、locator、name、definition、scope、limit、positive、negative | 最后六项为含 zh-CN 和 en 的对象。坐标相对解码后大图左上角，均严格在 0 到 1 之间。半径以短边为单位，严格在 0 到 0.5 之间 |
| rights | media_id、action | action 取 credit、licence 或 withdraw。优先核查撤回与署名遗漏 |

```sh
python -m pipeline.contributions inspect data/cache/proposal.json
```

通过初检只会返回待审记录和摘要。程序不会跟随外部投稿链接、写入稳定数据或授予发布权限。缓存路径由 Git 忽略，生产构建只读取明确指定的冻结输入。请勿将原始投稿作为公开数据文件提交。生态资料纠错请直接在议题中列出相关记录和引用，命令行工具不接受单独的生态提案。

## 复核照片

将初检输出中 `record.collection_plan` 的对象单独写为 `data/cache/plan.jsonl` 的一行。每行只含 observation 和 photo 两个整数。维护者独立执行，按下列第二条命令使用第一条输出的时间戳目录。

```sh
python -m pipeline.intake_stage --stage data/cache/plan.jsonl
python -m pipeline.contributions inspect data/cache/proposal.json --staged data/cache/staged/TIMESTAMP
```

1. 通过原始记录核对照片、观察、分类 ID、研究等级、冲突和观察者。核对每张图的确切权利人及归属。摄影和观察许可各自只能为 `cc-by` 或 `cc0`。按项目采用的来源映射核对 CC BY 4.0 或 CC0 1.0 的链接和条款。CC0 照片仅有观察者时，creator 填 `iNaturalist observation by @账号`，不推定拍摄者。
2. 核对下载版本、输入摘要、压缩、署名和衍生说明。查看审核用大图及缩略图，排除第三方屏幕、拼接、重复和同帧裁剪。去重算法可能漏检。不同角度可来自不同个体，不能据此推断其性别和虫态。
3. 采集器归档在隔离区，遵守批量和限速约束。遇到访问限制请暂停。工作区内的 `auto-approved` 只描述旧管线的规则检查。没有证据支持的用途继续隔离。正式接收后追加证据和衍生记录，更新谱系、成虫检索排除清单、署名和双层许可。补拍只计一次，且默认仅入馆。

## 分类与形态补正

- 保留旧名、来源版本、接受名及异名关系。标明地区、文字系统和有效性。重放祖先链、循环、跨源冲突及异名重复检查。对争议记录降低展示精度，复查受影响的生态、题目和双语索引。不得借改名增加种数。
- 核读引用的具体章节、图号或页码，记录适用虫态、反例和观察盲点。在用于标注的 WebP 大图上检查半径和视角，确保标注确实落在所述结构上。词条、热点与诊断规则分开审核。图片重裁后重新定位，旧摘要会使标记失效。新词条先按辅助证据处理。检索范围扩展要另审推理和反例。
- 生态断言逐条说明资料中的物种、地区、虫态、时间范围和证据类型。记录点、原生或引入分布与文献范围分别审查。敏感记录隐藏地点。文献没有明确支持的关系进入隔离。

## 独立复核

第二位复核者从原始来源独立重做检查，先记录分歧，再查对投稿。可以用下表中的字段写成 `data/cache/note.json`。其中两份摘要均来自同一次 `inspect` 的输出。

| 字段 | 内容 |
|---|---|
| submission_sha256、snapshot_sha256 | 提案、暂存证据和当前馆藏的绑定摘要 |
| method | independent-agent 或 independent-human，按实际复核方式填写 |
| date | UTC 日期，YYYY-MM-DD |
| outcome | recommend 建议采纳，hold 待核，reject 拒绝 |
| source_check | 核读的文献段落、页面或照片编号及核对结果 |
| scope_check | 支持的等级、虫态、范围和对照依据 |
| rights_check | 图、观察、文字和数据库各自许可与署名核对结果 |
| uncertainties | 未解决的疑点、限制和处置理由 |

```sh
python -m pipeline.contributions inspect data/cache/proposal.json --review data/cache/note.json
```

照片还需在上述命令加上相同的 `--staged` 参数。输入或馆藏变化时重新复核。命令只验证复核记录的结构和摘要，始终保留 pending 状态。维护者在 PR 中核对提交版本、贡献者与复核者的独立性、原始记录和核查结论。保留脱敏审核说明、分歧和处置证据。自动化复核不能冒称学者签署。遵守仓库当前保护规则，不通过自填姓名或修改标记绕过审批。证据不足、来源不明、许可冲突或仍在待核的材料不可进入稳定语料。

## 撤图、纠错和恢复

以下是已发生的换图事件，可在离线副本重放。

```sh
python -m pipeline.contributions inspect data/review/withdrawal-example.json
python -m pipeline.contributions impact med:777939133
python -m pipeline.contributions impact med:778073048
```

观察 421861422 的[两次来源核查](../data/intake/v0.4-source-change.json)确认原图从观察移除。旧编号只有[历史记录](../data/intake/quarantine.json)，现用编号 778073048 为同一帧的另一裁切。两图不能同时计入。示例命令应显示旧编号已退出当前网页、无署名清单项和衍生图，另有替代编号。同一观察可有不同的照片许可，替换需要重新核实。

1. 记录请求、来源、处置时间和版本。对有依据的风险立即暂停分发。先运行 `impact`，核对返回的 JSON 指针、署名和文件，再查同一观察、标注、复用关系、静态导出、文档及各版本资产。工具只定位公开 JSON 中明确的结构化引用，不保证检出所有自由文本、外部镜像和历史副本。
2. 对错误许可和署名重新核实原始条款。更新记录必须保留旧证据。撤图时在 withdrawn 追加 photo、reason 和 since，按需记录同一观察的 replacement。移除当前网页的两份衍生图，清理失效的练习、检索示例和关联证据，重新检查分区、统计和地理准入。
3. 重建和复核后发布更正，检查新缓存接管、旧缓存失效、断网重载和真实站点。旧离线设备在联网更新前可能仍持有旧副本。若权利请求涉及历史资产，单独跟进并记录授权与处置，不静默改写已发标签及校验清单。
4. 回退错误修订时新建分支，按提交撤销或修订，保留事件链。恢复项必须再次核实身份、权利和受影响用途，禁止直接恢复旧图片缓存或自动清除隔离状态。历史版本可以供差异检查，仍要符合当前分发条件。

## 回归和发行

先按[验收矩阵](ACCEPTANCE-MATRIX.md)运行构建、署名生成、离线验证和数据验收。对照复核前后的摘要和变更清单。

```sh
python -m pipeline.contributions snapshot
python -m pipeline.contributions audit
python -m unittest discover -s tests
```

`snapshot` 输出公开数据和 v1 接口各 JSON 内容的规范化 SHA-256，以及图片证据、准入处置和署名摘要。构建清单中的文件还按原始字节核验。公开图像字节另由离线验证器检查。与 `data/review/corpus.lock.json` 不符时，先查明每项差异，记录实际复核经过和变化原因。只在确认结果后将复核过的 JSON 保存为该文件，重新运行所有门禁。CI 的 Python 测试会复算这一记录。摘要用于发现漂移，不能证明内容正确或复核者身份。

提交 PR 时链接前后版本、核查证据、被隔离项目、复现命令及通过与失败的测试。依现行规则完成审查、清洁检出和部署后验收。仓库发行前仍需核对来源状态和可分发性。
