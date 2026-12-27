# Road to Naturalis

研发分支 road/naturalis，ZeroVer。0.10 至 0.14 只作内部里程碑。未过强制验收时保留原正式版本。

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
