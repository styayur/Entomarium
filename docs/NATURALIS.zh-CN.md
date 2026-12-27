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
