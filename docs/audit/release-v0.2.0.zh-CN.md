# v0.2.0 Morphology 发行验收

## 来源与生成

[PR #12](https://github.com/styayur/Entomarium/pull/12) 的末次提交为 93db9a76dddf6e81ccfcc328ae7692216a283ed7。独立代码和数据检查由并行代理执行，保护规则要求 PR，最低人工批准数为零。没有昆虫学专家签名。审计细节见[施工记录](../CONSTRUCTION-REPORT.zh-CN.md)。

| 环节 | 证据 |
|---|---|
| PR | [CI 51977415484](https://github.com/styayur/Entomarium/actions/runs/51977415484) 与 [CodeQL 51977415507](https://github.com/styayur/Entomarium/actions/runs/51977415507) 成功 |
| 主线 | [80c9a677b3ec903f19f0dfa31f5f3499f536fff2](https://github.com/styayur/Entomarium/commit/80c9a677b3ec903f19f0dfa31f5f3499f536fff2)，与已检查 PR 的文件树一致 |
| 主线检查 | [CI 51977777594](https://github.com/styayur/Entomarium/actions/runs/51977777594) 与 [CodeQL 51977777616](https://github.com/styayur/Entomarium/actions/runs/51977777616) 成功 |
| Pages | [部署 8865609326](https://api.github.com/repos/styayur/Entomarium/deployments/8865609326)，主线 CI 自动部署，早于 GitHub Release 上传完成。实际 SHA 同上 |
| 正式发行 | [v0.2.0](https://github.com/styayur/Entomarium/releases/tag/v0.2.0)，2026-12-26 16:52:04 UTC，公开、非预览，发行时 Latest |
| 标签 | annotated tag 对象 9f3009785a4cad694e805dee9c01a5035d471641，指向上述主线 |
| 归档 | [校验清单](v0.2.0/SHA256SUMS.txt)与四个附件均匿名下载成功。逐一匹配本地发行文件和 SHA-256，三份压缩包逐文件比对，解包站点复验 [46/46](v0.2.0/download.json) |

独立克隆中从合并 SHA 新建工作树，离线重建、署名生成无差异。构建 18/18，复核 17/17，[验收 46/46](v0.2.0/clean.json)，Python 24/24、类型检查、ESLint、Vitest 12/12、生产构建和三浏览器本地 63/63 通过。站点根路径、manifest、sw.js、JS 及 CSS 实际 bytes 与发行站点一致。

## 匿名实网

在生产域名的独立 Chromium 会话中先访问 v0.1.0、答题一次并保留页面。部署后请求服务工作线程更新，旧 entomarium-v0.1.0 被 entomarium-v0.2.0-9b909766ab37d0b1 取代，已答数仍为 1。2026-12-26 16:52:18 UTC 离线刷新可见标本。

[完整线上测试](v0.2.0/production.txt) 63/63，包括 Chromium、Firefox、移动 WebKit 中的图像解码、局部放大、术语、进度、语言、检索回退、版权链接、移动宽度、离线工作台与控制台检查。[独立本地运行](v0.2.0/release.txt)另存。分类树在下一版，生态功能在第五版，不计入本轮。

## 实验室性能及未达目标

公开站点三次独立浏览器配置，网络不限速。[同步下载发行包期间](v0.2.0/live.json) 的 LCP 为 2880、1760、2204 ms。[其他验收完成后的独立复测](v0.2.0/isolated.json) 为 1612、1676、2580 ms。两次运行各有一次超过 2500 ms，measure.mjs 两次均返回 1。六次 CLS 均为 0。事件代理最大记录为 16 ms，有一次没有采集到有效事件，未测得真实用户 INP。

发行和在线功能验收已完成，线上 LCP 目标尚未稳定达到。保留超标记录并带入下一版，重点减少首屏串行数据请求和随机大图等待。未将超标测量记作通过，未改动已发行的标签或附件。

后续记录见[周期报告](../ENTOMOGENESIS-FINAL-REPORT.zh-CN.md)。v0.6.1 时接受了这项历史性能例外，原始失败结果不变。

## 复现

从标签新建工作树。用 Python 3.12 安装 requirements.txt。按[当版验收矩阵](https://github.com/styayur/Entomarium/blob/v0.2.0/docs/ACCEPTANCE-MATRIX.md)依次重建、生成署名、核验并执行各级测试。当时在 app 中将 PW_BASE_URL 设为生产地址运行线上套件。当前站点已更新，不能用它重测当年的线上性能。历史态需切回标记版本及其前一版本再执行 node upgrade.mjs 指向前版 dist。使用 scripts/package-release.py，传入新输出目录与 --sha 对应合并提交。验收文件含时间，复现时应比较结论、原始输入、公开数据及文件哈希。

