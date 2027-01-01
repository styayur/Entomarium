# Morphology 图片准入与隔离记录

2026-12-26 UTC。仅记录本次核查，不表示外部专家签字或正式发行许可。

下表记录摄入时的 653 张图。经[成虫辨识筛查](adult-exclusions.zh-CN.md)及[分类复核](flag-review.zh-CN.md)后，`v0.2.0` 公开馆藏保留 652 张图，其中 303 个物种有种级配图。文末命令以该标签的代码和依赖为准。

## 核查结果

|项目|实测|
|---|---|
|v0.1.0 原影像|389 张全部找到同一观察下的照片 ID，未见撤回或图片许可代码、署名文字变化|
|新批次|297 张通过技术筛选的候选，经缩略图目检后保留 264 张供浏览，其中 CC BY 211、CC0 53|
|合计|12 目，305 个有图且无当前鉴定分歧的物种，653 张图，488 条观察，529 张 CC BY、124 张 CC0|
|多图|209 种至少两张，96 种只有一张。132 条观察含多张照片。不同观察的照片可能来自不同个体|
|观察级发育期|176 张成虫、17 张若虫、4 张幼虫、1 张卵，455 张未作断言|
|观察级性别|53 张雌、43 张雄，557 张未作断言|
|隔离|111 张重复或相似候选，33 张仅见巢、馆藏标签等间接证据或主体不清的候选。另有 2 条原记录撤下种级结论|

对 389 条旧记录及增量候选，以每批最多 25 个 ID 请求 [iNaturalist 观察 API](https://api.inaturalist.org/v1/docs/)，逐图校对观察关联、研究级共识、活跃分类 ID、学名和目级祖先。独立请求分类节点及祖先，用 [受控词表](https://api.inaturalist.org/v1/controlled_terms) 核对发育期和性别。照片的在线核验时间为 15:44:02–15:46:07 UTC，见逐图记录。对旧图复算的是本地两档衍生文件散列，旧图网络输入散列沿用首发档案，不声称已重新下载全部旧 JPEG。新图对实际下载的 JPEG 和衍生文件分别计算 SHA-256。

此次从历史发现缓存筛选优先补图的物种和每目候选。缓存仅用于选取待查 ID。发行输入来自复查后的冻结投影。新批次要求照片和观察的许可都为 CC0 或 CC BY，观察共识到种、无当前鉴定分歧且图像未被举报、隐藏或删除。长短边分别至少为 640、360 像素。比较原始输入 SHA-256 和 64 位平均哈希，汉明距离不超过 8 的新候选进入隔离。此方法可能误拒同色背景或相似角度的两幅不同照片，不能证明任意裁剪或变换绝不存在。新增浏览图不默认获准出题。

## 不确定性

* [观察 420423360](https://www.inaturalist.org/observations/420423360) 的照片 774926649 对应 *Sphex ichneumoneus*，应保留原署名 Will Pearce。
* 照片 760325872 和 776287871 各有一条仍生效且与多数意见不同的种级鉴定。当前鉴定同属一个目，仅保留目级身份。原断言留在旧版档案，禁止作为题目或种级统计依据。
* 照片 777270900 的 [61524](https://www.inaturalist.org/taxa/61524) 为复合群。[1470430](https://www.inaturalist.org/taxa/1470430) 为种。二者同名，复合群不贡献种数。
* iNaturalist 的活跃状态属于该平台的分类口径。分类节点存在未关闭平台标记的包括 Lepidoptera、Hymenoptera、Coleoptera、*Apis mellifera*、*Stagmomantis carolina*、*Hierodula transcaucasica*。这些为节点级计数，与单张照片的许可或举报状态独立。本次未对各标记的内容作推断。不能据此宣称已完成跨权威名录异名或中文名审核。
* 性别和发育期按观察读取唯一且没有反对票的社区标注。它们不保证同一观察的每张图均可辨认该特征。缺失、冲突、不可判定或观察许可不适用时一律为空。不发布坐标、地点、私有用户信息、评论、观察原文或原图 EXIF。

## 权利和复现

依据 [iNaturalist 内容许可说明](https://help.inaturalist.org/en/support/solutions/articles/151000175695)，观察许可与照片许可分别记录。旧批次有 65 条 CC BY-NC、7 条没有开放声明、3 条 CC BY-SA 的观察。只保留独立准入的照片和必要的来源、鉴定及许可审计信息，禁止携带其社区观察注记。照片许可版本映射核对 [iNaturalist 的许可模块](https://github.com/inaturalist/inaturalist/blob/main/app/models/shared/license_module.rb)。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 需要署名、链接及修改说明。[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 允许商业再分发和修改。CC0 来源的署名字符串只有权利状态，故明确标示观察账户，不将账户误作已核实的版权持有人。所有图片保留整帧，转成 WebP，浏览界面可放大和叠加标记。第三方权利独立保留。

* `data/intake/photos.jsonl` 为照片和观察的最小核查投影，`sha256_large` 绑定 `source_download_url` 的 large.jpg。兼容旧字段 `integrity.sha256_original`，它从来没有校验过上游 original.jpg。
* `data/intake/taxa.jsonl` 保存活跃状态、等级、祖先 ID 和学名。`data/intake/additions.jsonl` 保存新增图片记录。`data/intake/quarantine.json` 仅保存候选 ID 与排除原因，和需降级的历史图片 ID。原始 API 响应不得进入公开包。
* 离线复验使用 `python -m unittest discover -s tests -p test_intake.py -v` 和 `python -m pipeline.build`。不依赖本机 API 缓存。
* 在线复查使用 `python -m pipeline.intake_stage --recheck`。加验上游 JPEG 可改用 `--recheck-bytes`。线上变化导致非零退出，应单独核查差异和必要的下架措施，不自动覆盖历史证据。
* 新一批提交可运行 `python -m pipeline.intake_stage --stage plan.jsonl`。每行一个含正整数 `observation` 和 `photo` 的 JSON 对象，最多 400 项。输出写入忽略的 `data/cache/staged/`。提交前必须人工检查主体和授权，合并经审核的照片、新增记录及去重的分类投影，连同相应两档文件提交 PR。候选目录本身不会进入构建。
* [API 使用建议](https://www.inaturalist.org/pages/api%2Brecommended%2Bpractices) 要求限制批量和速率。复核脚本串行分批，每次请求至少间隔 1.1 秒。遇 429 停止。使用者需统筹同 IP 的每日及每小时流量，避免超过约每日一万次 API、每小时 5 GB 或每日 24 GB 媒体。
