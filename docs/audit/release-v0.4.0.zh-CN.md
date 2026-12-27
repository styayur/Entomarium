# v0.4.0 Discernment 发行验收

## 提交与审核

[PR #15](https://github.com/styayur/Entomarium/pull/15) 末次提交 07a82339e7b41f5643937670e02dbd7268468da6，[CodeQL 52045577306](https://github.com/styayur/Entomarium/actions/runs/52045577306)、[CI 52045577290](https://github.com/styayur/Entomarium/actions/runs/52045577290) 成功。仓库保护规则未要求外部人工批准。自动化代理进行了交叉复核，尚无昆虫学专家签署。

[功能 PR #14](https://github.com/styayur/Entomarium/pull/14) 的末次提交 04b7401 对应 [CI 51984921161](https://github.com/styayur/Entomarium/actions/runs/51984921161) 和 [CodeQL](https://github.com/styayur/Entomarium/actions/runs/51984921171)。该轮曾修复 4 个文本插入风险。合并后复查发现来源换图，停止该提交的 Pages 任务。正式发行基于后续 PR #15。保留拍摄者和原始观察，撤旧图，仅展示作者新裁切的版本，屏蔽 6 个无效或语种不符的俗名。[差异题复核](differential-v0.4.zh-CN.md)逐项列出证据边界。

PR 首次 CI 在 Firefox 加载全图库后超时。修复缩略图加载和缓存写入后重新运行通过。清洁检出首轮三进程下 104/105，WebKit 末项超过 5 秒，快照包含幼虫标签。保留[失败摘要](v0.4.0/first-attempt.txt)。在相同提交及相同超时下，单独三次和双进程完整复测均通过。

## 清洁检出与发布

[合并提交 a62c583](https://github.com/styayur/Entomarium/commit/a62c583d71ea2b7c6aab5a84835843c5c1493a5a) 及主线 [CodeQL 52045884495](https://github.com/styayur/Entomarium/actions/runs/52045884495)、[CI 52045884484](https://github.com/styayur/Entomarium/actions/runs/52045884484) 通过。独立工作树从该 SHA 检出，Python 3.12 重建和生成署名后无文件差异。[验收](v0.4.0/clean.json) 53/53、Python 49 项、Node 26.14.0 下 npm ci、类型检查、ESLint、Vitest、Vite 和[本地浏览器](v0.4.0/release.txt) 105 项均通过。

主线 CI 自动[部署 Pages 8873554700](https://github.com/styayur/Entomarium/actions/runs/52045884484/job/160926306986)。核对入口、服务工作线程、清单、JS 和 CSS 与清洁构建一致后，于 2026-12-27T02:55:26Z 发布 [Stable Release](https://github.com/styayur/Entomarium/releases/tag/v0.4.0)，当时为 Latest。[标签对象 f419dfdec83a6244e073ef0f4922035867c7b876](v0.4.0/release.json) 指向同一合并提交。

## 线上与下载

[匿名生产测试](v0.4.0/production.txt) 在 Chromium、Firefox 和模拟手机的 WebKit 共 105 项通过。[生产测量](v0.4.0/live.json)三个全新 Chromium 配置的 LCP 为 2412、2072、2164 ms，CLS 为 0、0、0，交互事件最长用时为 16、16、16 ms。该计时仅为实验室代理指标，无法代表真实用户的 INP。

[生产版本切换](v0.4.0/upgrade.json)在匿名 Chromium 上实测。v0.3.0 已答一题，更新到 entomarium-v0.4.0-33bc1b8ece83a688，旧缓存消失，答题数和离线图片可用。清洁检出的两个本地版本模拟也通过。

[公开校验清单](v0.4.0/SHA256SUMS.txt)与四个公开附件均经匿名下载，与本地发行文件逐字节比对。核验 SHA-256 后，将压缩包中的每个文件与清洁检出、构建产物及许可文件逐项对照。[下载包复验](v0.4.0/download.json) 53/53。
