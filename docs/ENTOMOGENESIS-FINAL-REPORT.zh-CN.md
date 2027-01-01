# Entomarium · v0.1.0 至 v0.6.0 开发与发行报告

核验时间 2026-12-27 03:59 UTC。起点为 [v0.1.0 Specimen](https://github.com/styayur/Entomarium/tree/v0.1.0)（6d52321）。[生产工作台](https://styayur.github.io/Entomarium/#/study)、[正式发行页](https://github.com/styayur/Entomarium/releases/tag/v0.6.0)与[开放接口](https://styayur.github.io/Entomarium/api/v1/index.json)在核验时对应 v0.6.0 Entomogenesis，提交 `696c0de3ded5626991edc9b77ccb93803ba06187`。工作台和接口会随部署更新，复现时请固定同一标签和附件。

五个版本均已建立独立分支，通过 PR 合并，完成附注标签、公开正式发行、Pages 部署、匿名功能测试和发行物复验。v0.6.0 核验时是 Latest。27 项整改的证据与使用边界见 C 节。**全周期签收状态为 CLOSED_WITH_ACCEPTED_EXCEPTION**（用户于 v0.6.1 明确接受 v0.2 历史公网 LCP 例外，原签收状态 BLOCKED）。v0.2 的两轮生产性能脚本均以 1 退出，不能把后续版的改进或历史包的本机复测写回当时的线上结果。下文列出该例外及恢复条件。

## A. 发行矩阵

| 版本 | PR | 合并提交 | 附注标签 | 正式发行 | UTC时间 | 主线CI | CodeQL | Pages部署 | 线上结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v0.2.0 Morphology | [#12](https://github.com/styayur/Entomarium/pull/12) | [80c9a677b3ec903f19f0dfa31f5f3499f536fff2](https://github.com/styayur/Entomarium/commit/80c9a677b3ec903f19f0dfa31f5f3499f536fff2) | [v0.2.0](https://github.com/styayur/Entomarium/tree/v0.2.0) | [Stable](https://github.com/styayur/Entomarium/releases/tag/v0.2.0) | 2026-12-26T16:52:04Z | [51977777594](https://github.com/styayur/Entomarium/actions/runs/51977777594) | [51977777616](https://github.com/styayur/Entomarium/actions/runs/51977777616) | [8865609326](https://api.github.com/repos/styayur/Entomarium/deployments/8865609326) | [63/63](audit/release-v0.2.0.zh-CN.md) |
| v0.3.0 Taxonomy | [#13](https://github.com/styayur/Entomarium/pull/13) | [0fc3ff145e7533acb854c1e8a349f6779df65de4](https://github.com/styayur/Entomarium/commit/0fc3ff145e7533acb854c1e8a349f6779df65de4) | [v0.3.0](https://github.com/styayur/Entomarium/tree/v0.3.0) | [Stable](https://github.com/styayur/Entomarium/releases/tag/v0.3.0) | 2026-12-26T17:24:23Z | [51981008600](https://github.com/styayur/Entomarium/actions/runs/51981008600) | [51981008602](https://github.com/styayur/Entomarium/actions/runs/51981008602) | [8866002977](https://api.github.com/repos/styayur/Entomarium/deployments/8866002977) | [81/81](audit/release-v0.3.0.zh-CN.md) |
| v0.4.0 Discernment | [#15](https://github.com/styayur/Entomarium/pull/15) | [a62c583d71ea2b7c6aab5a84835843c5c1493a5a](https://github.com/styayur/Entomarium/commit/a62c583d71ea2b7c6aab5a84835843c5c1493a5a) | [v0.4.0](https://github.com/styayur/Entomarium/tree/v0.4.0) | [Stable](https://github.com/styayur/Entomarium/releases/tag/v0.4.0) | 2026-12-27T02:55:26Z | [52045884484](https://github.com/styayur/Entomarium/actions/runs/52045884484) | [52045884495](https://github.com/styayur/Entomarium/actions/runs/52045884495) | [8873554700](https://api.github.com/repos/styayur/Entomarium/deployments/8873554700) | [105/105](audit/release-v0.4.0.zh-CN.md) |
| v0.5.0 Ecology | [#17](https://github.com/styayur/Entomarium/pull/17) | [c722dc155c5080d34ae91f93d919ba71647c6014](https://github.com/styayur/Entomarium/commit/c722dc155c5080d34ae91f93d919ba71647c6014) | [v0.5.0](https://github.com/styayur/Entomarium/tree/v0.5.0) | [Stable](https://github.com/styayur/Entomarium/releases/tag/v0.5.0) | 2026-12-27T03:25:05Z | [52049489723](https://github.com/styayur/Entomarium/actions/runs/52049489723) | [52049489717](https://github.com/styayur/Entomarium/actions/runs/52049489717) | [8874008848](https://api.github.com/repos/styayur/Entomarium/deployments/8874008848) | [126/126](audit/release-v0.5.0.zh-CN.md) |
| v0.6.0 Entomogenesis | [#18](https://github.com/styayur/Entomarium/pull/18) | [696c0de3ded5626991edc9b77ccb93803ba06187](https://github.com/styayur/Entomarium/commit/696c0de3ded5626991edc9b77ccb93803ba06187) | [v0.6.0](https://github.com/styayur/Entomarium/tree/v0.6.0) | [Stable](https://github.com/styayur/Entomarium/releases/tag/v0.6.0) | 2026-12-27T03:50:02Z | [52052434335](https://github.com/styayur/Entomarium/actions/runs/52052434335) | [52052434355](https://github.com/styayur/Entomarium/actions/runs/52052434355) | [8874300332](https://api.github.com/repos/styayur/Entomarium/deployments/8874300332) | [147/147](audit/release-v0.6.0.zh-CN.md) |

[五版标签与资产核验清单](audit/published-assets.json)列出 GitHub 的标签指向、公开状态和每个附件的 SHA-256。2026-12-27 03:55 UTC 再次逐件比对 25 个匿名下载文件，全部与 GitHub 摘要匹配。

提交列为实际部署的主线提交。PR、运行、部署及标签均可点击，最右列链接逐版中文验收记录。版本发布时逐一核对 Stable、Latest 与标签对象。GitHub Pages 由主线 CI 自动部署，因此可能早于同版本附件上传完成。仓库规则未要求独立人工批准。代码和科学数据的独立复核由自动化代理完成，未取得外部昆虫学专家签署。

- v0.4 的[初次合并](https://github.com/styayur/Entomarium/pull/14)后，发现来源照片 777939133 已撤下。停止该次发行，经 [#15](https://github.com/styayur/Entomarium/pull/15) 用经核实的替代图 778073048 处理并重测，未为前一个提交创建正式标签。
- [#16](https://github.com/styayur/Entomarium/pull/16) 单独增加工作流安全扫描。v0.5 合入前核对并保留这一改动。五个版本的实际 PR 末次提交、检查和合并记录见各版报告。

## B. 规模、来源与性能

| 版本 | 目 | 科 | 属 | 有图种 | 独立照片 | 观察 | CC0 | CC-BY | 图谱词 | 标注照片 | 标注点 | 易混组 | 旧题 | 形态任务 | 生态任务 | 有资料种 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v0.1.0 | 12 | 104 | 240 | 270 | 389 | 389 | 71 | 318 | — | 0 | 0 | 12 | 291 | 0 | 0 | 0 |
| v0.2.0 | 12 | 108 | 264 | 303 | 652 | 487 | 124 | 528 | 87 | 151 | 210 | 12 | 243 | 0 | 0 | 0 |
| v0.3.0 | 12 | 108 | 264 | 303 | 749 | 583 | 154 | 595 | 126 | 188 | 275 | 12 | 243 | 0 | 0 | 0 |
| v0.4.0 | 24 | 120 | 276 | 315 | 773 | 600 | 162 | 611 | 126 | 188 | 275 | 12 | 243 | 449 | 0 | 0 |
| v0.5.0 | 24 | 120 | 276 | 315 | 773 | 600 | 162 | 611 | 126 | 188 | 275 | 12 | 243 | 449 | 27 | 80 |
| v0.6.0 | 24 | 120 | 276 | 315 | 773 | 600 | 162 | 611 | 126 | 188 | 275 | 12 | 243 | 449 | 27 | 80 |

[复算数据](audit/coverage.json)取自带附注标签的 Git 对象。物种数按有图来源种级 ID 计算，科属取同一谱系中的 ID。目按 iNaturalist 的固定[目级标识](../data/taxonomy/order_ids.json)统计，竹节虫的 Phasmida 与 Phasmatodea 共用 ID。名录只作核对。来源鉴定、名录接受、图片能支持的判断是三个不同字段。图片按来源照片号和下载输入 SHA-256 分别去重，核对全部衍生 WebP 的摘要，不把缩略图、裁切、热点或其他分辨率当成新照片。

首版有 28 个简表术语和 47 条目级诊断行，当时没有新图谱字段。最终 126 个结构化词条另有 95 项双语教学说明，两组存在重合。仅 60 个词条有已核局部标记，188 张图上共 275 处。按局部标记口径计目标，不将配图数与标记数相加。

旧题由 291 降至 243。原发布数据可以按标签追溯，复查曾发现无缓存重建只产生 283 题和零组辨析，且存在同目选项重复。验收改为从固定输入重建，未通过的候选和分类变更均有记录。详见[旧教学语料复核](audit/review-legacy.zh-CN.md)和[逐版施工记录](CONSTRUCTION-REPORT.zh-CN.md)。

按任务计有 449 项形态练习和 27 项生态练习。按同图组和标准答案折叠，35 项盲检与辨识、35 项推理与探索重合，形态练习剩 379 组。生态题有 1 个重复考点，保留 26 个。新题保守计 405，衡量图组与考点，不能推为 405 个独立科学结论。另有 122 组新旧题重叠，故旧题单列。网络中的 719 个学习节点是数据记录数。

### 各期目标差额

下表列出还缺多少，0 表示按该期口径达到或超过，横线表示该期未列此目标。对 v0.4 起的有效题量采用前述去重口径。

| 版本 | 目 | 种 | 影像 | 形态词 | 局部标注 | 辨析组 | 有效题 | 有生态资料的种 |
|---|---|---|---|---|---|---|---|---|
| v0.2 | 6 | 0 | 0 | 0 | 0 | 13 | — | — |
| v0.3 | 10 | 147 | 151 | 0 | — | 28 | — | — |
| v0.4 | 0 | 285 | 727 | 54 | — | 63 | 321 | — |
| v0.5 | 2 | 485 | 1,227 | 124 | — | 88 | 595 | 170 |
| v0.6 | 4 | 685 | 2,227 | 224 | 225 | 138 | 1,095 | 420 |

[原目标](ROADMAP.zh-CN.md)未变。v0.3 实现 7 个目的部分科级检索，v0.4 五种核心模式和 v0.5 四种生态玩法均有完整流程。规模不足限制冷门类群、差异组合和未见照片的覆盖。能从任何可用照片进入工作台，缺少对应证据时会明确提示。额外 12 目只能浏览，不能强行套用已有成虫检索表。

### 资料与权利

[基线来源审计](audit/open-data-feasibility.zh-CN.md)、[次级来源调查](audit/secondary-sources.zh-CN.md)和[后续复测](audit/source-recheck.zh-CN.md)覆盖 iNaturalist、GBIF、Wikimedia Commons、Catalogue of Life、ITIS、Smithsonian、BHL、博物馆及文献。遇到访问限制、授权版本不明、缺少标本照片或无法明确衍生权利时保留候选。未使用生成图。新增目筛选详见[增量核查](audit/expansion-v0.4.zh-CN.md)。

- 全部照片来自 iNaturalist，CC0 1.0 共 162 项，CC BY 4.0 共 611 项。已核对[逐图署名](https://github.com/styayur/Entomarium/blob/v0.6.0/ATTRIBUTIONS.json)、来源、实际下载地址、原图链接及变换。时空摘录使用独立观察许可，共 314 条，其中 CC BY 215 条、CC0 99 条。图像许可不自动授予观察文字权利。
- 采用 [Catalogue of Life 固定名录](https://doi.org/10.48580/dgyy9)核对学名和异名，保留 CC BY 4.0 引用及修改记录。科学资料以原文定位和项目撰写的教学摘要呈现。代码 AGPL-3.0，原创说明 CC BY 4.0，CC0 仅适用于项目有权释放的自有结构化部分。详见[许可清单](https://github.com/styayur/Entomarium/blob/v0.6.0/app/public/api/v1/licenses.json)。
- 基线 389 图的输入字节曾重新下载核对。[增量准入](audit/intake-v0.2.zh-CN.md)、[多图复核](audit/intake-v0.3.zh-CN.md)、[生态核查](audit/ecology-v0.5.zh-CN.md)与[地点隐私](audit/geography-v0.5.zh-CN.md)分别留有证据。下载输入可能经过来源端缩放，摘要指实际取得的文件。

### 生产性能

| 版本 | 导航加载ms | 题图就绪ms | LCP各次ms | CLS峰值 | 交互代理ms | JS字节 | 首屏传输KiB | 搜索ms | 堆MiB | 缓存MiB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [v0.1.0](audit/performance-0.1.0-live.json) | 1189.1 | 2466.8 | 2472、3204、1024 | 0.0361 | 120 | 35812 | 184.5 | 32.9 | 9.5 | 1.8 |
| [v0.2.0](audit/v0.2.0/live.json) | 791.1 | 1977.6 | 2880、1760、2204、1612、1676、2580 | 0 | 16 | 52985 | 362.5 | 32.8 | 9.5 | 3.3 |
| [v0.3.0](audit/v0.3.0/live.json) | 2065.2 | 2099.8 | 2076、2184、1956 | 0 | 16 | 72880 | 472.5 | 32.5 | 12.1 | 3.8 |
| [v0.4.0](audit/v0.4.0/live.json) | 2098.5 | 2181.9 | 2412、2072、2164 | 0 | 16 | 101587 | 527.3 | 33.2 | 12.1 | 3.7 |
| [v0.5.0](audit/v0.5.0/live.json) | 2205.9 | 2290.3 | 2244、2108、2424 | 0 | 16 | 121618 | 530.0 | 36.1 | 12.1 | 4.1 |
| [v0.6.0](audit/v0.6.0/live.json) | 881.2 | 919.9 | 2244、836、896 | 0 | 16 | 137939 | 573.3 | 32.7 | 15.4 | 6.2 |

数据链接在版本列。每轮三个全新 Chromium 配置，1280 × 800，不人为限速。各 JSON 记录 CPU、系统、浏览器和地址。v0.2 合并展示[首次](audit/v0.2.0/live.json)与[独立复测](audit/v0.2.0/isolated.json)六条，其他版本三条。LCP 逐次列出，CLS 与交互为最大值，其余为中位数。题图就绪取首图解码完成时刻。首屏网络量不含后台服务工作线程。JS 为解码字节。搜索测三次输入到第二个动画帧。堆占用可能经过浏览器取整。缓存体积为缓存响应体合计。Event Timing 是实验室交互代理，有一次未捕获有效事件。没有真实访问者 INP 数据。

v0.6 三次执行全馆分批展开，均达到 773 项列表。包含 12 次点击及最后一件照片解码，分别耗时 2546.4、1005.6、1054.5 ms，赋予缩略图地址 53、53、53 张。结果受滚动停留、网络和机器负载影响。另见[本地样本](audit/performance-0.6.0-preview.json)。

## C. P0–P2 整改矩阵

逐条保留任务第 3 节的 27 项要求。表中“已核”表示对应提交的实现和所列范围有复验记录，“待核”表示尚缺列出的证据。学术内容采用资料核对和自动化代理交叉复核，未获得昆虫学专家签署。

[逐版复算结果](audit/coverage.json)来自[独立统计脚本](../scripts/audit-coverage.py)。版本来自 Git 对象，照片按输入 SHA-256 与媒体 ID 去重，科和属依据有图种的谱系键计数，异名和复合群不增加种数。v0.1.0 至 v0.6.0 全部读取实际附注标签。脚本核对每个 WebP 的字节、署名索引及数据清单。不能据此推断来源网站今天的许可或位置状态。

### P0 科学可信度与数据合法性

| 要求 | 实现位置 | 对应提交 | 验收方法与实测结果 | 状态 | 剩余风险 |
|---|---|---|---|---|---|
| P0.1 扩展每个代表性物种的多视角影像。 | `pipeline/intake.py`、`data/intake/multiview-v0.3.json` | `6884b31`、`e586964`、`d9cca73` | 按有图种 ID 分组。315 种中 181 种有 2 图、133 种有 3 图、1 种有 4 图。另 8 图未确认至种。 | 已核 | 236 种有多次观察，79 种只来自单次观察。多图不能保证同一个体或固定解剖视角。 |
| P0.2 尽可能区分性别、成虫、幼虫及其他发育阶段。 | `pipeline/intake.py`、`app/src/views/morphology.ts` | `4c42169`、`09c0021`、`a62c583` | 对照观察注释与许可。226 条观察对应成虫 278 图、若虫 17 图、幼虫 4 图、卵 1 图。105 条观察对应雌 82 图、雄 61 图。 | 已核 | 473 图无阶段，630 图无性别。注释针对观察记录，多图未必指向单一个体。 |
| P0.3 建立可追溯的形态学术语与诊断特征数据库。 | `data/morphology/atlas.json`、`pipeline/atlas.py` | `b0fda29`、`bc37694` | `tests/test_atlas.py` 和独立复算核对唯一 ID、双语范围、限制、正反例和引用。126 个术语引自 60 个来源，其中 12 个支持检索，114 个作辅助解释。 | 已核 | 仅 60 个术语有标注图，其余保留文字依据。 |
| P0.4 核验中文俗名、学名、异名和分类身份。 | `pipeline/tree.py`、`data/taxonomy/col-match.jsonl`、`data/taxonomy/name-evidence.json` | `bc37694`、`e586964`、`d9cca73` | `tests/test_taxonomy.py` 及独立核对。334 个种级节点中 274 个对齐、58 个待核、2 个冲突。1,044 条异名关联 200 个目标。315 个有图种中对齐 260 个、待核 55 个。 | 已核，分级保留 | 对齐限固定名录及所比谱系。物种标签保留来源身份，不能据名称匹配确认照片中的物种。 |
| P0.5 区分权威名称、地区性俗名、社区名称及未核验名称。 | `pipeline/build.py`、`app/src/views/tree.ts`、`data/intake/quarantine.json` | `b0fda29`、`bbf5def`、`d9cca73` | [名称证据](audit/names.zh-CN.md)覆盖 18 个有图种，机构用名 14 条、地区用名 5 条、文献用名 4 条。另有中文 114 条、英文 215 条标为社区未核验。隔离 6 条失效或语种不符的名称。 | 已核 | 名单有地域和时效限制，其余种无独立中文名证据时需保留学名。 |
| P0.6 建立逐条科学断言的证据与置信度记录。 | `pipeline/claims.py`、`pipeline/atlas.py`、`pipeline/ecology.py`、`pipeline/graph.py` | `bc37694`、`c722dc1`、`696c0de` | [教学记录](audit/claims-v0.6.zh-CN.md)覆盖 43 条目级特征、12 条限制、28 条简表和 12 项比较，逐条限定范围、来源和置信等级。126 条图谱词条、178 条生态事实、8 条关系、27 条补充和 27 道题均有对应证据。改动原文、来源或指向的拒绝测试通过。 | 已核 | 教学等级不等同于统计置信概率或对某张照片的专家鉴定。 |
| P0.7 建立图片级许可与贡献者署名记录。 | `pipeline/licensing/rules.py`、`scripts/gen-notices.py`、`ATTRIBUTIONS.json` | `4c42169`、`c916e03`、`d9cca73` | 比对 773 张图与 773 行署名、原观察链接、许可、全图与缩略图摘要。CC BY 4.0 共 611 张，CC0 1.0 共 162 张。 | 已核 | 观察与照片分别授权。75 条受限或未注明开放许可的旧观察仅保留溯源与身份，不复用阶段、性别或地域。 |
| P0.8 保留全部已有有效数据及其溯源信息。 | `data/intake/photos.jsonl`、`data/intake/quarantine.json`、Git 版本历史 | `6d52321`、`5e6329c`、`d9cca73` | 逐版对照媒体 ID、输入摘要与撤图登记。389 张首版图保留 387 个原 ID。776108687 因屏幕内第三方内容隔离，777939133 由同一观察新裁切版本 778073048 替代。其余沿用 ID 的输入摘要不变。 | 已核 | 历史归档保留旧版证据。既有题目经复核后退出题库的记录须通过历史版本核查。 |
| P0.9 对不确定、相互冲突或许可不明的材料实施隔离，而非强行纳入。 | `pipeline/intake.py`、`pipeline/build.py`、`data/ecology/review.json` | `c916e03`、`d9cca73`、`c722dc1` | 核对准入清单和媒体等级。202 条图片候选排除，2 张撤图，7 图仅保留到目，1 图保留复合群。生态候选 239 条陈述与关系中隔离 53 条。 | 已核 | 隔离单据需随新资料复查。旧版的原始来源随时可能更换或撤回。 |

### P1 科学辨识与教学体验

下表的早期浏览器实测取自 [v0.4.0 生产验收](audit/v0.4.0/production.txt)。工作台与知识网络等后续功能见 [v0.6.0 生产验收](audit/v0.6.0/production.txt)。每项流程覆盖 Chromium、Firefox 及模拟手机的 WebKit。测试文件位于 `app/tests/e2e/`，单元测试位于 `app/tests/unit/`。

| 要求 | 实现位置 | 对应提交 | 验收方法与实测结果 | 状态 | 剩余风险 |
|---|---|---|---|---|---|
| P1.1 互动式标本观察。 | `app/src/views/study.ts`、`network.ts`、`components/imageView.ts` | `09c0021`、`696c0de` | 从标本馆展开 773 图，末图能解码。图号、标记和证据在切图、深层链接、窄屏、双语、刷新及后退中保持对应。工作台与网络新增三浏览器 21 项通过。 | 已核 | 离线照片受本机缓存限制。 |
| P1.2 诊断特征局部标注。 | `pipeline/atlas.py`、`app/src/views/morphology.ts` | `b0fda29`、`bc37694` | 核对 188 张图、275 处标记的图像摘要与词条。用 `workbench.spec.ts` 验证缩放后位置及引用，未匹配术语不创建标记。 | 已核 | 可见部位有遮挡、角度和清晰度限制。标记不得迁移到其他照片。 |
| P1.3 标本多图对比。 | `app/src/views/morphology.ts`、`app/src/components/imageView.ts` | `09c0021`、`93db9a7` | `workbench.spec.ts` 切换图像同时核对署名和标记。双栏保持独立照片和缩放，未定种记录未合并进物种相册。 | 已核 | 对比依赖可用视角，离线只能使用完整缓存的照片。 |
| P1.4 目级和部分科级二歧检索。 | `app/src/core/key.ts`、`app/src/views/dichotomy.ts`、`app/src/views/family.ts` | `09c0021`、`bbf5def` | `key.test.ts` 验证 12 条成虫典型路线均可到达。 `family.spec.ts` 遍历 7 个目、14 个科的成虫对照，观察缺失时停在目。 | 已核，范围限定 | 另 12 目仅供观察，每条科级路线只比较两种代表型。 |
| P1.5 分类树探索。 | `pipeline/tree.py`、`app/src/views/tree.ts` | `bc37694`、`bbf5def`、`e586964` | 独立追溯 772 个节点的父链，无循环。`tree.spec.ts` 共 15 项线上检查通过，覆盖键盘折叠、等级、别名、争议、同名复合群和回链。 | 已核 | 目录含 334 个种级节点，不能将未配图、争议节点或异名另计为有图种。 |
| P1.6 相似类群辨析。 | `data/morphology/pair-evidence.json`、`app/src/views/comparison.ts`、`app/src/views/practice.ts` | `26877f6` | [对照复核](audit/differential-v0.4.zh-CN.md)逐组查看 12 组、24 张对照照片。 `practice.spec.ts` 核验双侧理由和署名。 | 已核 | 仅 1 组留作未见观察测试，类群与例外覆盖有限。 |
| P1.7 多种基于形态证据的游戏模式。 | `pipeline/practice.py`、`app/src/views/practice.ts` | `26877f6` | 单选唯一性与训练隔离复算。辨识 148、特征探索 219、推理 35、盲检 35、差异 12。共 449 个模式任务，按同图组和答案合并为 379 组。 | 已核 | 35 道盲检与辨识、35 道推理与探索重复考查同一图组及答案。任务数不能代表独立观察次数。 |
| P1.8 错误原因解释和学习反馈。 | `app/src/core/learning.ts`、`app/src/views/practice.ts`、`app/src/views/progress.ts` | `26877f6`、`04b7401` | `practice.spec.ts` 和 `progress.spec.ts` 共 24 项线上检查，覆盖错误回顾、判断依据、未见图、导入导出、旧记录恢复和存储禁用。复习间隔为 1、3、7、14、30 天。 | 已核 | 本地记录依赖浏览器存储与备份。生态练习单独按回合计分。 |
| P1.9 科学术语双语解释。 | `data/morphology/atlas.json`、`app/src/core/i18n.ts`、`app/src/views/morphology.ts` | `09c0021`、`bc37694` | 逐词检查 126 条中英文名称、定义、范围、限制、正反例。 `workbench.spec.ts` 验证无结果反馈和有标注图的术语跳转。 | 已核 | 译名可能存在地区差异。参考书名和学名沿用原文。 |
| P1.10 根据证据质量动态限制鉴定精度。 | `pipeline/release_checks.py`、`app/src/core/key.ts`、`app/src/views/family.ts` | `c916e03`、`bbf5def`、`a62c583` | 512 张照片具成虫检索准入。 `key.test.ts` 核对全未知、全否定、同时支持多个候选和无效路径。未定种 8 图未进入辨识练习或旧题库。 | 已核 | 检索结果为有限范围的候选。来源的物种记录不等于照片可以独立支持种级鉴定。 |

### P2 数据覆盖与长期扩展

| 要求 | 实现位置 | 对应提交 | 验收方法与实测结果 | 状态 | 剩余风险 |
|---|---|---|---|---|---|
| P2.1 扩展昆虫目、科、属与物种覆盖。 | `pipeline/intake.py`、`pipeline/tree.py`、`data/taxonomy/order_ids.json` | `4c42169`、`e586964` | 逐版按同一 iNaturalist 谱系键复算。有图种覆盖由 12 目、104 科、240 属、270 种增至 24 目、120 科、276 属、315 种。 | 已核，规模有缺口 | 定向补图导致各目取样不均。未混用其他体系凑足目数。 |
| P2.2 建立生态信息体系。 | `pipeline/ecology.py`、`app/src/views/ecology.ts`、`app/src/views/fieldGame.ts` | `c722dc1` | `tests/test_ecology.py` 核对证据、阶段和关系方向。80 种、178 条陈述、8 组有向关系，另有生活史 8、功能 6、生境 6、关系 7 题。 | 已核 | 27 题中两题涉及同一化蛹环境，保守计 26 个考点。地域与物种范围不得外推。 |
| P2.3 建立地理分布及生境信息体系。 | `pipeline/geo.py`、`data/ecology/accounts.json`、`app/src/views/ecology.ts` | `c722dc1` | `tests/test_geo.py` 检查许可、隐私、冲突和观察匹配。600 条观察中 314 条公开月份，311 条同时公开大洲。9 组生境。文献中分列原生 10、引入 9、入侵 2 和区域记载 1。 | 已核 | 12 月占 172/314。观察覆盖 202 个来源种级 ID，只有 30 个同时有生态资料，不能据此绘制完整分布。 |
| P2.4 建立增量采集和去重管线。 | `pipeline/intake_stage.py`、`pipeline/intake.py`、`tests/test_intake.py` | `4c42169`、`6884b31`、`d9cca73` | 重复候选、许可变化、观察关联错配和文件改动均有拒绝测试。773 个照片 ID、773 个输入摘要、773 个全图摘要。重算 1,546 份 WebP 字节均匹配。 | 已核 | 感知哈希无法发现所有裁切或换图，需保留逐次来源核查。 |
| P2.5 建立开放数据导出及版本管理。 | `pipeline/graph.py`、`pipeline/exchange.py`、`scripts/verify-open.py`、`scripts/package-release.py` | `696c0de` | 12 类实体、4,775 节点、9,401 条唯一有向边。图迁移与差量回放、闭图验证、格式互校及篡改拒绝均通过。从[公开包独立执行](audit/v0.6.0/standalone.txt)并运行[示例](audit/v0.6.0/example.txt)。 | 已核 | 索引随部署变化，研究复现应固定标签，保留相同版本的各表与独立署名。 |
| P2.6 建立第三方贡献与科学审核机制。 | [贡献流程](CONTRIBUTIONS.zh-CN.md)、`pipeline/contributions.py`、`data/review/`、`.github/ISSUE_TEMPLATE/` | `696c0de` | 标本、纠错、权益入口，以及暂存、两份独立记录核对、快照漂移、撤图追溯和重新准入拒绝测试通过。实际保留 2 张历史撤图记录。14 份公开 JSON 进入复核锁。 | 已核 | 摘要只能检测内容变化。独立核查身份、科学审批与 GitHub 合并权限须分别管理。 |
| P2.7 优化数据加载、缓存及离线使用能力。 | `app/public/sw.js`、`app/src/core/store.ts`、`app/upgrade.mjs`、`app/live-upgrade.mjs` | `93db9a7`、`07a8233`、`696c0de` | [线上升级](audit/v0.6.0/upgrade.json)保留已答数，旧版本缓存退出，断网重载和关联证据通过。按需校验练习、生态和网络。三次完整展开均到 773 图。 | 功能已核，见性能例外 | 离线只显示已留存的照片。v0.2 线上六次测量有两次超过 2500 ms。 |
| P2.8 完善自动化质量保障与持续维护能力。 | `.github/workflows/ci.yml`、`codeql.yml`、`scripts/verify-release.py`、`app/tests/` | `c916e03`、`8372648`、`696c0de` | 各版本的清洁构建及公开包复验见 D 节。最终 25 项构建、24 项离线验证、69 项数据检查、118 项 Python、32 项单元及 147 项端到端通过。代码和工作流均扫描。 | 已核，见性能例外 | [v0.4 首轮超时](audit/release-v0.4.0.zh-CN.md)留有记录。需继续观察依赖警告、低速网络和真实设备。 |


## D. 验收证据与复现

| 版本 | 构建 | 离线验证 | 数据验收 | Python | Vitest | 清洁浏览器 | 生产浏览器 | 公开下载 | 校验和 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v0.2.0 | 18 | 17 | [46/46](audit/v0.2.0/clean.json) | 24 | 12 | [63](audit/v0.2.0/release.txt) | [63](audit/v0.2.0/production.txt) | [46/46](audit/v0.2.0/download.json) | [SHA-256](audit/v0.2.0/SHA256SUMS.txt) |
| v0.3.0 | 20 | 18 | [48/48](audit/v0.3.0/clean.json) | 40 | 12 | [81](audit/v0.3.0/release.txt) | [81](audit/v0.3.0/production.txt) | [48/48](audit/v0.3.0/download.json) | [SHA-256](audit/v0.3.0/SHA256SUMS.txt) |
| v0.4.0 | 21 | 19 | [53/53](audit/v0.4.0/clean.json) | 49 | 30 | [105](audit/v0.4.0/release.txt) | [105](audit/v0.4.0/production.txt) | [53/53](audit/v0.4.0/download.json) | [SHA-256](audit/v0.4.0/SHA256SUMS.txt) |
| v0.5.0 | 23 | 21 | [62/62](audit/v0.5.0/clean.json) | 75 | 30 | [126](audit/v0.5.0/release.txt) | [126](audit/v0.5.0/production.txt) | [62/62](audit/v0.5.0/download.json) | [SHA-256](audit/v0.5.0/SHA256SUMS.txt) |
| v0.6.0 | 25 | 24 | [69/69](audit/v0.6.0/clean.json) | 118 | 32 | [147](audit/v0.6.0/release.txt) | [147](audit/v0.6.0/production.txt) | [69/69](audit/v0.6.0/download.json) | [SHA-256](audit/v0.6.0/SHA256SUMS.txt) |

表中计数均为通过数，逐版本对应同一合并对象。所有版本均包含 TypeScript、ESLint、Vite 与三浏览器。v0.1 对照记录为 12 项离线验证、40 项验收、10 项 Vitest 和 12 项 Chromium。重建问题详见[施工记录](CONSTRUCTION-REPORT.zh-CN.md)。v0.4 清洁工作树第一次出现 [WebKit 超时](audit/v0.4.0/first-attempt.txt)，保留同一超时设置，单测三次与双并发完整复测通过。

[验收矩阵](ACCEPTANCE-MATRIX.md) · [科学策略](SCIENTIFIC-DATA-POLICY.md) · [分类](audit/taxonomy-v0.3.zh-CN.md) · [形态](audit/atlas-independent.zh-CN.md) · [差异辨识](audit/differential-v0.4.zh-CN.md) · [数据字典](OPEN-DATA.zh-CN.md) · [Schema](../data/schemas/) · [版本变动](../CHANGELOG.md) · [末版部署证明](audit/v0.6.0/release.json) · [生产字节比对](audit/v0.6.0/api-live-checksums-06.txt)。

v0.6 首轮匿名验收中 6 项在页面导航时超时。同期清单请求也在 10 秒内未收到 HTTP 响应。保留[首轮失败记录](audit/v0.6.0/first-attempt.txt)和[原超时逐项复测](audit/v0.6.0/recovery.txt)。完整套件沿用 30 秒单项限制与原断言，复测使用两个并发进程。表内列完整复测结果。另从 v0.5 和 v0.6 的公开数据进行[正反向增量回放](audit/v0.6.0/migration.json)，151 个新增节点、177 个节点内容更新、551 条新增边，逆向后摘要与基线一致。

### 从空目录重建

在装有 Git、Python 3.12、Node 26.14.0 的环境中，用以下 POSIX shell 命令执行。Windows 可将虚拟环境激活路径换为 Scripts/Activate.ps1，环境变量采用 PowerShell 语法。复核机为 Windows，CI 另在 Ubuntu 运行。以下命令不发布任何内容。

```sh
git clone https://github.com/styayur/Entomarium.git
cd Entomarium
git fetch --tags
git switch --detach v0.6.0
test "$(git rev-parse HEAD)" = "696c0de3ded5626991edc9b77ccb93803ba06187"
test "$(git cat-file -t v0.6.0)" = tag
python3.12 -m venv ../entomarium-venv
. ../entomarium-venv/bin/activate
python -m pip install -r requirements.txt
python -m pipeline.build
python scripts/gen-notices.py
python -m pipeline.contributions audit
python scripts/verify-release.py
python scripts/acceptance.py --data app/public/data --assets app/public --out ../acceptance.json
python -I -S -B scripts/verify-open.py
python -m unittest discover -s tests
python scripts/audit-coverage.py --through 6 --out ../coverage.json
git diff --exit-code
test -z "$(git status --porcelain)"
cd app
npm ci
npx playwright install --with-deps chromium firefox webkit
npm run typecheck
npm run lint
npm run test:unit
npm run build
PW_PORT=4256 npm run test:e2e -- --workers=2
cd ..
git worktree add --detach ../ecology-dist v0.5.0
(cd ../ecology-dist/app && npm ci && npm run build)
(cd app && node upgrade.mjs ../../ecology-dist/app/dist)
python scripts/package-release.py ../artifacts --sha "$(git rev-parse HEAD)"
(cd ../artifacts && sha256sum -c SHA256SUMS.txt)
```

生产站点以 app/dist 为根，项目路径为 /Entomarium/。需要复测当前线上版本时，先确认版本及部署 SHA，再在 app 内执行以下命令。检测报告写到仓库外。measure.mjs 在超过阈值时返回非零退出码。旧标签请按对应发行报告的历史命令执行，不能用今天的线上版本补测过去的生产访问。

```sh
PW_BASE_URL=https://styayur.github.io/Entomarium/ npm run test:e2e -- --workers=2
node measure.mjs https://styayur.github.io/Entomarium/ ../../live.json
```

### 匿名取得发行文件

```sh
mkdir ../public-060
cd ../public-060
base=https://github.com/styayur/Entomarium/releases/download/v0.6.0
for file in SHA256SUMS.txt entomarium-v0.6.0-acceptance.json entomarium-v0.6.0-dist.tar.gz entomarium-v0.6.0-licenses.tar.gz entomarium-v0.6.0-open-data.tar.gz
do
  curl -fsSLO "$base/$file"
done
sha256sum -c SHA256SUMS.txt
mkdir portable
tar -xzf entomarium-v0.6.0-open-data.tar.gz -C portable
python -I -S -B portable/scripts/verify-open.py
python -I -S -B portable/examples/study.py med:777984524
tar -xzf entomarium-v0.6.0-dist.tar.gz
python ../Entomarium/scripts/acceptance.py --data dist/data --assets dist --out download.json
```

下载应符合原 SHA-256。再次打包时验收文件包含检测时间，需分别核对内容、指标和原始资产。版本证明还记录当时的部署 ID、标签对象、CI 和 Latest 状态。后续维护只追加撤销和改正记录，保留历史证据。

## E. 风险与恢复条件

1. **历史性能门禁。** v0.2 两轮匿名生产实验的 LCP 分别有 2880 和 2580 ms，两轮均返回 1。已从 v0.3 起并行预取首图和数据，后续 v0.3 至 v0.5 各三次均低于 2500 ms。另对当时的公开站点归档独立逐字节核验 1,317 个文件，用原标签脚本在本地回放的 [LCP 为 168、140、180 ms](audit/v0.2.0/archive-local.json)。原部署已由后续版本接替。用户已明确接受该项历史例外，签收关闭。不能回写标签，也不能将本地结果冒充历史实网结果。
2. **分类与图像。** 固定名录仍有待核与冲突，双名冲突、同名复合群和地域用名需专业复核。未注明的阶段和性别保持未知。多图不表示同一个体，也不保证出现关键解剖面。12 组比较只覆盖指定代表型。
3. **生态证据。** 80 个有文献资料的种集中于易查到引用的类群，月份偏向 12 月。观察地点仅到大洲。取样缺失不等于物种缺失，不能由形态、月份或观察柱状图推定原生范围和个体行为。
4. **教学与审核。** 训练、留测按观察切分，182 与 73 次观察之间无交集。旧分类题及标本馆可展示留测材料，未见练习会排除本机已展示过的同次观察。跨设备或清除数据后无法识别先前曝光。贡献流程和回归锁无法单独证明审稿人资质。专家审定、持续巡查来源撤图及许可变化仍需长期维护。
5. **运行环境。** 桌面 Chromium、Firefox 和模拟 iPhone 的 WebKit 不能代表所有真机。网络与滚动停留会影响图片请求数。离线保留基础数据、知识图和有限照片，缓存受浏览器配额与回收策略影响。npm ci 在新锁文件首次安装时审计为 0 项，GitHub 在 2026-12-27 03:48 UTC 仍列出 1 条中等级别的 [Pillow 告警](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9)。该条目未列修复版本。仓库的 pipeline、scripts、app/src 和 tests 未查到直接调用 ImageMath。Pillow 当时用于离线图像处理。[Naturalis v0.15.0](../SECURITY.md) 已从处理流程移除该依赖。旧标签仍保留原有依赖。
