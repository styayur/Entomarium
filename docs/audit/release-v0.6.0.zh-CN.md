# v0.6.0 Entomogenesis 发行验收

## 提交与审核

[PR #18](https://github.com/styayur/Entomarium/pull/18) 末次提交 c542dba2432739becc0b2e31b65d070f5904f5c6，[CodeQL 52052031883](https://github.com/styayur/Entomarium/actions/runs/52052031883)、[CI 52052031906](https://github.com/styayur/Entomarium/actions/runs/52052031906) 成功。仓库保护规则未要求外部人工批准。自动化代理进行了交叉复核，尚无昆虫学专家签署。

本轮独立代码及数据复查对照 773 个照片 ID、下载摘要、观察和许可，检查保留集与训练集在观察层面的分离，逐项核验旧题号和答案未变。按复查意见把实际下载地址与原图链接分列，并给旧检索卡补入 55 条声明链接。详见[逐项教学引文](claims-v0.6.zh-CN.md)、[当版审核流程](https://github.com/styayur/Entomarium/blob/v0.6.0/docs/CONTRIBUTIONS.zh-CN.md)与[重算数据](coverage.json)。

## 清洁检出与发布

[合并提交 696c0de](https://github.com/styayur/Entomarium/commit/696c0de3ded5626991edc9b77ccb93803ba06187) 及主线 [CodeQL 52052434355](https://github.com/styayur/Entomarium/actions/runs/52052434355)、[CI 52052434335](https://github.com/styayur/Entomarium/actions/runs/52052434335) 通过。独立工作树从该 SHA 检出，Python 3.12 重建和生成署名后无文件差异。[验收](v0.6.0/clean.json) 69/69、Python 118 项、Node 26.14.0 下 npm ci、类型检查、ESLint、Vitest、Vite 和[本地浏览器](v0.6.0/release.txt) 147 项均通过。

主线 CI 自动[部署 Pages 8874300332](https://github.com/styayur/Entomarium/actions/runs/52052434335/job/160947476171)。核对入口、服务工作线程、清单、JS 和 CSS 与清洁构建一致后，于 2026-12-27T03:50:02Z 发布 [Stable Release](https://github.com/styayur/Entomarium/releases/tag/v0.6.0)，当时为 Latest。[标签对象 174c87627824fe9ddf06fccc9941f10044ae4291](v0.6.0/release.json) 指向同一合并提交。

## 线上与下载

[匿名生产测试](v0.6.0/production.txt) 在 Chromium、Firefox 和模拟手机的 WebKit 共 147 项通过。[生产测量](v0.6.0/live.json)三个全新 Chromium 配置的 LCP 为 2244、836、896 ms，CLS 为 0、0、0，交互事件最长用时为 16、16、16 ms。该计时仅为实验室代理指标，无法代表真实用户的 INP。

[旧站升级](v0.6.0/upgrade.json)保留已答数 1 和断网重载能力，旧缓存已退出。第一次完整访问有 6 项 Chromium 页面导航超时，独立 HTTPS 请求同样未能在 10 秒内取得清单。保留[第一轮事件记录](v0.6.0/first-attempt.txt)，同一部署和原超时条件下[六项单独复测](v0.6.0/recovery.txt)通过，随后重新执行完整双并发套件。

[10 处线上字节摘要](v0.6.0/api-live-checksums-06.txt)与清洁构建和公开发行包都一致，含全部 5 个 API 端点。对下载后的开放数据包用隔离 Python 运行[标准库验证](v0.6.0/standalone.txt)及[教学研究示例](v0.6.0/example.txt)。新旧两版公开资料[差量回放](v0.6.0/migration.json)双向一致。

[公开校验清单](v0.6.0/SHA256SUMS.txt)与四个公开附件均经匿名下载，与本地发行文件逐字节比对。核验 SHA-256 后，将压缩包中的每个文件与清洁检出、构建产物及许可文件逐项对照。[下载包复验](v0.6.0/download.json) 69/69。
