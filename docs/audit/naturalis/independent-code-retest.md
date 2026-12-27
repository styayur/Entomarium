# Naturalis 独立 AI 代码复测

## 复测边界

2026-12-27 UTC，PR [#23](https://github.com/styayur/Entomarium/pull/23)，接续[初审](independent-code.md)。同一独立 AI 审查代理在隔离上下文中复查产品和开发代码，自行构造输入及对照。未修改产品或执行 GitHub 审批，没有人类专家参与本次代码复测。

本轮读到的是研发中的工作区。初审基线为 `25774531df42b00b71665b6ba8c220baba41ff41`。复测期间 HEAD 合并主线至 `0aff177927595d9df2658e4ff18994e0ecdc346d`，两者间仅变更 Dependabot 配置。下述修复包括尚未提交的文件，不能用任一提交单独重建。各数据量是相应检查时的快照，后续批次和正式 RC 需另行核对。

**阶段结论**　初审六项高优先级问题均有对应的代码整改。原有跨虫态推理错误、备份静默遗漏及复测中发现的并发缓存写入错误，已在定向回归中消失。CI 依赖关系按代码核对。完整发行包、正式评分、生产环境和大规模性能尚未在本轮验证。下文记录覆盖口径的两处修正及跨平台构建的注意事项。

## 逐项结果

|初审编号|结论和直接证据|
|---|---|
|G6-01 准入与许可|[审计](../../../scripts/naturalis-audit.py) 和[工作台](../../../scripts/review-naturalis.py) 读取所有 `visual-*.json`，审计拒绝重复照片，要求批准照片与准入集合相等，检查观察独立性、分类、原件和两种衍生图摘要。[准入](../../../pipeline/admit.py) 在发布前用缓存原件重新编码核对。另行交叉核对的 2,259 条记录全部相符，具体口径见下。|
|G6-02 跨虫态推理|[界面](../../../app/src/views/diagnosis.ts) 隔离各虫态草稿并保留撤销状态。[核心](../../../app/src/core/diagnosis.ts) 接收初审的 `stage:adult`、`prolegs:present`、`eyes:triangle`、`foreleg:grasp` 后，实测 `invalid=true` 且 `tentative=null`。界面切换和撤销仅核对代码。|
|G6-03 开放矩阵|[字符矩阵](../../../data/morphology/character-matrix.json) 由运行时、开放包共用。核查时版本为 1.3.0，成虫 48 格、幼体 4 格，涉及 30 条断言、17 项来源。基准预检未报未验证映射。[打包器](../../../scripts/package-release.py) 纳入矩阵、性状、图像复核和分类资料。[独立校验器](../../../scripts/verify-open.py) 检查矩阵与断言关系及包内清单。开发快照的内部清单遗漏已修复。|
|G6-04 发布前安全检查|[CI](../../../.github/workflows/ci.yml) 主线调用同一版本的 [CodeQL 工作流](../../../.github/workflows/codeql.yml)，覆盖 Actions、Python、JavaScript/TypeScript。Pages 依赖数据、应用、E2E 和 security，随后是 release、publish。写权限隔离，发布前核对 main 最新提交及标签。PR 仍单独触发扫描。提交标题或数据规模检查本身无法证明正式评分与各项审查完成，仍须核对实际提交对应的运行记录。|
|G6-05 迁移与备份|[学习存储](../../../app/src/core/learning.ts) 成功重读并验证历史后解除保护。[进度页](../../../app/src/views/progress.ts) 提示不完整并为文件使用 `entomarium-partial-` 前缀。Node 24.24.0 下以非空旧预设及一条历史模拟暂时读失败，部分备份带有标记，读恢复后可保存，完整备份清空再导入后内容一致。中断期间新写入保持于内存，原记录未被空值覆盖。未在本轮执行已部署版本的浏览器升级。|
|G6-06 采集上限与恢复|[采集器](../../../pipeline/harvest.py) 流式读取，检查声明长度和实际累计字节，影像上限 16,000,000 字节，API 上限 48,000,000 字节。缓存命中也检查大小与摘要，异常分支关闭响应。[补采](../../../pipeline/supplement.py) 共享停止信号和对象存储限速，分类目录查询串行。四项模拟测试和新增并发复现的结果见下。|
|G6-07 待查名称|[虫态档案](../../../app/src/views/stageRecords.ts)、[馆藏](../../../app/src/views/collection.ts) 标示来源用名状态，[交换层](../../../pipeline/exchange.py) 输出 `identificationRemarks`。对原有 915 条公开地理观察做内存转换，845 条已对齐、70 条待查，卵期无性别值。新地理投影仍需按最终公开集合重计。|
|G6-08 采集排序|[采集计划](../../../pipeline/harvest.py) 将暂缓、待定及基准样本的标识预留与已接收的覆盖计数分开。[定向采集](../../../pipeline/depth.py) 按现有对齐类群选择补充目标。复查时又排除了已撤回和只见痕迹的影像。|
|G6-09 易混与视角统计|[覆盖审计](../../../scripts/naturalis-audit.py) 按层级和名称组合匹配，计入目，并将缺少映射的 Anisoptera 单列。[深度统计](../../../scripts/naturalis-depth.py) 冻结开发基线中，处于易混范围且无热点的种名由 177 修正为 286，增加革翅目 55、螳螂目 54。热点存在不保证能证明具体鉴别结构。历史方向标签被覆盖的问题已修复。|
|G6-10 详情文本|[馆藏详情](../../../app/src/views/collection.ts) 对外来名称、限定说明与结构标签使用文本节点，链接独立设置并限制协议。此项为源码复核。|
|G6-11 推理范围|枚举 12 个成虫代表型的 28 组非习性、非可变的不同轴组合。至少一组能产生暂定结果的有 Coleoptera、Diptera、Mantodea、Orthoptera、Odonata。鞘翅加咀嚼式口器只支持 Coleoptera。未知值无惩罚，保留并列支持。此项衡量特定两轴输入的覆盖能力，不构成准确率。|
|G6-12 性能|[自定义练习](../../../app/src/views/custom.ts) 预建子节点和后代索引。馆藏列表按每批 60 张加载，鉴定筛选预建集合。重复键合成的[微基准](../../../scripts/naturalis-bench.mjs) 仍无法给出最终真实数据的首屏、持续滚动、存储及离线重载结论。|

## 数据边界的交叉核对

- 分别读取[早期记录](visual-legacy.json)、[第四批](visual-4.json)、[第五批](visual-5.json)，按照片 ID 与[准入表](../../../data/intake/naturalis.json)、原始照片记录和新增媒体记录连接。第五批更新后已再次执行此项核对，该批账本 SHA-256 为 `68a3b9d273f457efcb5c955d0f28c2c162ba8b85defb054e45dda6a593829435`。批准数分别为 29、870、1,360，合计 2,259 个不同观察，与历史馆藏观察集合无交集。每一条的观察、分类标识、下载件和两张 WebP 的摘要相符。354 加 630 条暂缓记录的照片与观察均未进入馆藏。这批新增照片为 CC BY 1,878 张、CC0 381 张。[视角记录](../../../data/review/observations.json) 覆盖后两批合计 2,230 张，其中 2 张为痕迹。早期 29 张的初筛记录不能据此视为完成了同样的后续语义复核。
- 合并 `data/derived/media.jsonl` 和 `data/intake/additions.jsonl` 后，扣除撤回表的两条记录，得到 3,087 张媒体、2,914 个不同观察，照片许可分别为 CC BY 2,531 张、CC0 556 张。重新读取 `app/public` 下 6,174 个 WebP 文件，逐项计算 SHA-256 均与媒体记录一致。未重新联系许可方。以上数量仅表示已落盘的媒体集合，另有用途限制及痕迹记录。
- 冻结鉴定集为原 20 例和扩展 160 例，另有 4 加 12 项对照。以 [v1 影像补充摘要](evaluation-v1-assets.json) 合并两批实际案例，对 3,089 条媒体原始记录（含两条已撤回）交叉检查。180 个照片 ID 和 180 个观察 ID 分别唯一，与媒体两种 ID 的交集为空。540 个原件及衍生图摘要未命中，感知哈希最小汉明距离为 9。早期另运行 `node scripts/identification-benchmark.mjs` 作预检，当时公开馆藏仍为 1,727 张。未调用正式评分选项。
- [蜻蜓性状](../../../scripts/import-odontraits.py) 用 3 份本地来源 CSV 重建 24 条记录，与冻结投影一致。内存加入原版本后，生态条目所涉物种由 80 增至 102，事实由 178 增至 250。[欧洲传粉昆虫](../../../scripts/import-pollinators.py) 核对 4 份本地来源表，重建记录与冻结 JSON 一致，19 个物种可生成 49 条区域事实，未见空生境清单。这里只核对来源投影和代码行为，科学语义及文献适用性另属 G2。
- [地理复筛](../../../pipeline/rescreen.py) 对受保护、受威胁、地图不可用或条件未知的观察清除观察人、洲、月，分国汇总只接受单一匹配、未扣留且非痕迹的记录，按同种同国至少两名不同观察人生成汇总。此处仅检查拟生成数据的代码路径，最终还需核对实际公开字段及撤回传播。

## 新发现和回归证据

1. **并发缓存写入已修复。** 五个线程用独立 SQLite 连接及五个任务 ID，在同步屏障后返回同一份模拟响应。共享临时路径会发生竞争。改用独立临时文件后，Windows 上仍两次出现 `PermissionError [WinError 5]`。加入进程内提交锁、复用同摘要的现有文件后，连续 10 轮各有 5 条正确映射、1 个同摘要缓存文件、0 个残留临时文件。此试验只涵盖单进程内并发。
2. **下载回归通过。** 在项目 Python 环境用 `unittest` 执行 [BatchTests](../../../tests/test_harvest.py) 下的 `test_oversized_downloads_never_enter_cache`、`test_limited_hosts_and_retry`、`test_pause_on_repeated_outage_and_reset_after_success`、`test_resume_content_addressed_download`，4 项通过。使用模拟响应，无外部采集。
3. **开发快照的内部摘要清单已修复。** [快照脚本](../../../scripts/snapshot-open.py) 首次和重复打包均已启用内部清单，并检查顺序。仅取形态及复核目录的 5 个文件，以固定时间戳生成两份临时压缩包，二者逐字节相同，成员顺序及内部 SHA-256 逐项正确。工作区的 `pipeline/graph.py`、`LICENSE-CONTENT`、`LICENSE-DATA` 和 `docs/DATA-LICENSE-POLICY.md` 在检查时仍含 CRLF。[检出规则](../../../.gitattributes) 已指定 LF，正式打包应核对新检出目录中实际输入字节。这项小包试验未覆盖完整发行的两次独立构建。
4. **覆盖口径已修正。** `harvest.plan` 现从分母排除两张撤回影像与两张痕迹影像，仍为这四张预留标识。历史媒体 `med:777700796` 同时具备 Dorsal 与 Head 标签，旧视角字典最后一条覆盖前一条。保留方向标签后，复算 `611cb72` 冻结基线，至少有一个方向记录的种名由 2 增至 3，分别为 Apachyus athertonensis、Validiblatta australasiae、Vellea cruenta。具有多个方向的种名仍为 0。
5. **追加采集测试通过。** 同一测试类中另运行并通过 `test_concurrent_downloads_share_one_checked_cache_entry`、`test_supplement_prioritises_documented_gaps_and_isolates_synonyms`、`test_stage_discovery_is_scoped_to_cited_cycles`、`test_wrong_stage_returned_by_api_stays_out_of_queue`、`test_sensitive_records_fail_closed` 五项。

本轮限于代码、冻结记录和定向试验。完整验收、线上运行结果、正式发布和匿名附件下载不在本轮结论内。
