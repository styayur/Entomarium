# v0.3.0 Taxonomy 发行验收

## 版本和复现

[PR #13](https://github.com/styayur/Entomarium/pull/13) 末次提交 bbf5defed25444f15966057848be66191b7eed5a。[CI 51980648091](https://github.com/styayur/Entomarium/actions/runs/51980648091) 和 [CodeQL 51980648247](https://github.com/styayur/Entomarium/actions/runs/51980648247) 成功。独立代理复核了 989 个异名及其父键、14 个科级示例、原图与缩略图、旧版升级和 360 像素屏幕上的全部分支。审批规则未要求独立人工批准。没有昆虫学专家签字。

[合并提交 0fc3ff1](https://github.com/styayur/Entomarium/commit/0fc3ff145e7533acb854c1e8a349f6779df65de4) 与 PR 的内容一致。[主线 CI](https://github.com/styayur/Entomarium/actions/runs/51981008600) 与 [主线 CodeQL](https://github.com/styayur/Entomarium/actions/runs/51981008602) 对应同一 SHA。

使用 Python 3.12、Node 26.14.0，在独立克隆的全新工作树依照[当版验收矩阵](https://github.com/styayur/Entomarium/blob/v0.3.0/docs/ACCEPTANCE-MATRIX.md)执行。离线再生成无差异，20 项构建门禁、18 项离线验证、[48 项验收](v0.3.0/clean.json)、Python 40、TypeScript、ESLint、Vitest 12、Vite 及[三浏览器 81 项](v0.3.0/release.txt)通过。使用两套真实 dist 同源升级到 entomarium-v0.3.0-fa096e9a94079402，旧数据缓存清除，已答数保留为 1，断网刷新成功。v0.2.0 起服务工作线程接管页面时会自动刷新，测试相应去掉重复的强制导航。

## 正式发布

GitHub 主线 CI 自动部署 Pages，早于 [GitHub Release](https://github.com/styayur/Entomarium/releases/tag/v0.3.0) 完成上传。[版本证明](v0.3.0/release.json)给出标签对象、合并 SHA、正式发布时刻、Latest、运行编号、部署记录与实测摘要。Pages 的入口、服务工作线程、清单和 JS、CSS 与该提交清洁构建的对应文件相同。

## 线上使用

2026-12-26 17:24:23 UTC 正式发布。主线 CI 部署 8866002977。两个在发布前打开的匿名 Chromium 配置均在 v0.2.0 上完成答题并等待生产站点升级。在 17:24:38 和 17:24:39 UTC 两次确认，旧缓存 entomarium-v0.2.0-9b909766ab37d0b1 消失，新的缓存与清洁构建版本相同，已答题数为 1，离线重载后图片解码成功。网络故障期间未创建新发行。恢复后仅使用原清洁构建，预备的备用分支未写入文件且已移除。

[生产实验室测量](v0.3.0/live.json)使用三个全新桌面 Chromium 配置，LCP 为 2076、2184、1956 ms，CLS 为 0。三次交互事件的最大用时均为 16 ms。这是实验室事件计时，不能当作真实用户 INP。短期样本满足 LCP 目标，不能消除站点长期网络波动风险。

[线上测试](v0.3.0/production.txt) 在 3 种浏览器共 81/81。公开 dist 下载遇到传输停滞，改为 22 个 HTTP 206 区段重新获取，按顺序拼接。89,897,481 字节 SHA-256 为 9755d125cf0cac6ff7bd8094abb8cbec351ff1f6b104dae5eb270666b86b18c7。与[公开清单](v0.3.0/SHA256SUMS.txt)及本地发行包一致。其他附件匿名获取，按公开校验和逐份核对，所有归档内文件与清洁构建或许可文件逐一比对。[解包后验收](v0.3.0/download.json)为 48/48。
