# v0.5.0 Ecology 发行验收

## 提交与审核

[PR #17](https://github.com/styayur/Entomarium/pull/17) 末次提交 d35239ee1053bcd5ed0a1bddf909e5405562db0f，[CI 52048391721](https://github.com/styayur/Entomarium/actions/runs/52048391721)、[CodeQL 52048391718](https://github.com/styayur/Entomarium/actions/runs/52048391718) 成功。仓库保护规则未要求外部人工批准。自动化代理进行了交叉复核，尚无昆虫学专家签署。

独立复核已检查[生态与练习](ecology-v0.5.zh-CN.md)的物种、阶段、关系方向、答案与引文，并验证[观察子集](geography-v0.5.zh-CN.md)的独立许可、署名、区域匹配和缺失位置处理。保留 80 个物种的 178 条资料，剔除 53 条候选。314 条月份记录中有 311 条可展示大洲。训练任务若按图片组和正确答案折叠，449 项合为 379 组，加上生态练习 26 个不同考点，合计 405。

## 清洁检出与发布

[合并提交 c722dc1](https://github.com/styayur/Entomarium/commit/c722dc155c5080d34ae91f93d919ba71647c6014) 及主线 [CodeQL 52049489717](https://github.com/styayur/Entomarium/actions/runs/52049489717)、[CI 52049489723](https://github.com/styayur/Entomarium/actions/runs/52049489723) 通过。独立工作树从该 SHA 检出，Python 3.12 重建和生成署名后无文件差异。[验收](v0.5.0/clean.json) 62/62、Python 75 项、Node 26.14.0 下 npm ci、类型检查、ESLint、Vitest、Vite 和[本地浏览器](v0.5.0/release.txt) 126 项均通过。

主线 CI 自动[部署 Pages 8874008848](https://github.com/styayur/Entomarium/actions/runs/52049489723/job/160939150035)。核对入口、服务工作线程、清单、JS 和 CSS 与清洁构建一致后，于 2026-12-27T03:25:05Z 发布 [Stable Release](https://github.com/styayur/Entomarium/releases/tag/v0.5.0)，当时为 Latest。[标签对象 ce1c43663e57e21a502f2c90b5d4583964215ab6](v0.5.0/release.json) 指向同一合并提交。

## 线上与下载

[匿名生产测试](v0.5.0/production.txt) 在 Chromium、Firefox 和模拟手机的 WebKit 共 126 项通过。[生产测量](v0.5.0/live.json)三个全新 Chromium 配置的 LCP 为 2244、2108、2424 ms，CLS 为 0、0、0，交互事件最长用时为 16、16、16 ms。该计时仅为实验室代理指标，无法代表真实用户的 INP。

[线上切换](v0.5.0/upgrade.json)从已答一题的匿名 v0.4.0 配置开始。新版接管后，旧缓存退出，原答题数仍为 1，断网刷新成功。线上三次 LCP 均低于 2.5 秒。

[公开校验清单](v0.5.0/SHA256SUMS.txt)与四个公开附件均经匿名下载，与本地发行文件逐字节比对。核验 SHA-256 后，将压缩包中的每个文件与清洁检出、构建产物及许可文件逐项对照。[下载包复验](v0.5.0/download.json) 62/62。
