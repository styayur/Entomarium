# Entomarium · Road to Phylogeny

本页记录从 [v0.6.0](https://github.com/styayur/Entomarium/tree/v0.6.0) 到 v0.9.0 的四次交付。下表中的应用入口随线上部署更新，历史数据请按版本下载。[正式发布记录](https://github.com/styayur/Entomarium/releases)中的各版本均链接主线构建与匿名验收日志。该日志包含实际部署对象、生产浏览器测试及发布操作，最终状态以发行页与生产清单为准。

| 版本 | 主要入口 | 构建与核验 |
| --- | --- | --- |
| [v0.6.1 Assurance](https://github.com/styayur/Entomarium/releases/tag/v0.6.1) | [自定义练习](https://styayur.github.io/Entomarium/#/practice?kind=custom) | [PR #19](https://github.com/styayur/Entomarium/pull/19) · [主线](https://github.com/styayur/Entomarium/actions/runs/52066063866) |
| [v0.7.0 Biodiversity](https://github.com/styayur/Entomarium/releases/tag/v0.7.0) | [科属检索](https://styayur.github.io/Entomarium/#/family?genus=Coccinellidae) | [PR #20](https://github.com/styayur/Entomarium/pull/20) · [主线](https://github.com/styayur/Entomarium/actions/runs/52083330111) |
| [v0.8.0 Ontogeny](https://github.com/styayur/Entomarium/releases/tag/v0.8.0) | [物种发育](https://styayur.github.io/Entomarium/#/ontogeny?taxon=inat:48484&stage=larva) | [PR #21](https://github.com/styayur/Entomarium/pull/21) · [主线](https://github.com/styayur/Entomarium/actions/runs/52083885893) |
| [v0.9.0 Phylogeny](https://github.com/styayur/Entomarium/releases/tag/v0.9.0) | [系统发育树](https://styayur.github.io/Entomarium/#/phylogeny) | [系统发育数据](https://styayur.github.io/Entomarium/api/v1/phylogeny.json) · [生产清单](https://styayur.github.io/Entomarium/data/manifest.json) |

## v0.9.0 的学习路径

1. 由谱系树上的多选框确定一组有图种，再与阶段、变态类型和演化分支取交集。按来源谱系回答学名或单选题。综合练习交替抽取不同领域。题源不足时，按实际可用题数结束。未见筛选按观察去重，纯文字题不参与。来源记录题不能作野外鉴定结论。
2. 浏览器最多保存最近三十轮完成记录和二十份命名配置。旧进度备份只含个人表现、收藏与观察曝光。v0.20.0 支持备份配置与近期成绩，导入缺少这些字段的旧备份时会保留本机已有的配置与成绩。错题按最后一次答案筛选，薄弱点为累计正确率低于 75% 的已练知识点。
3. v0.9.0 的九种发育图谱分为五种完全变态、三种不完全变态和一种无变态。22 张阶段例图使用来源观察注释，独立观察不可拼成同一个体的成长史。性别差异、龄期和季节关系只在有物种文献时呈现。见[发育资料](../data/ecology/development.json)和[原有生态补充资料](../data/ecology/supplement.json)。
4. 分类树按来源记录组织，演化树展示取样类群间的文献假说。左侧展开、搜索分支，右侧选择两个目，观察最近共同节点。切换有翅类假说时保留两目。下方比较翅、口器、前足和变态。可由工作台、知识网络和分支练习往返。

## 实际增长与边界

| 指标 | v0.6.0 | v0.9.0 | 增量 |
| --- | ---: | ---: | ---: |
| 有图目 / 科 / 属 | 24 / 120 / 276 | 25 / 122 / 289 | 1 / 2 / 13 |
| 有图种 | 315 | 329 | 14 |
| 独立照片 | 773 | 828 | 55 |
| CC0 / CC BY | 162 / 611 | 175 / 653 | 13 / 42 |
| 形态术语 | 126 | 144 | 18 |
| 科级二歧对照 / 属级代表型对照 | 7 / 0 | 8 / 1 | 1 / 1 |
| 知识节点 / 关系 | 4775 / 9401 | 5004 / 9904 | 229 / 503 |

统计按有图来源种级 ID、照片 ID 及内容摘要复算。新增 14 个有图种包括原有无图分类节点。新增观察的地理资料暂缓发布，仍公开 314 条粗粒度记录。馆藏到 1,000 种、3,000 张照片、350 个术语还差 671 种、2,172 张和 206 个术语。[准入与撤回](BIODIVERSITY.zh-CN.md)记录了影像复核、来源查询及其限制。

[演化树依据](../data/taxonomy/phylogeny.json)采用文献综合，不估算分支年代。早期有翅类默认采用[近期研究支持的古翅类假说](https://doi.org/10.1073/pnas.2614706123)，保留[另外两种拓扑](https://english.cas.cn/newsroom/research-news/202610/t20261010_1202180.shtml)供比较。啮虫目位置与传统长翅目范围采用折叠表达。独立参考 [Peters 等](https://doi.org/10.1186/1471-2148-14-52)、[Wipfler 等](https://pmc.ncbi.nlm.nih.gov/articles/PMC6386694/)及 [Johnson 等](https://pubmed.ncbi.nlm.nih.gov/30478043/)。所有 25 个目在每种假说中各出现一次。可用[开放数据说明](OPEN-DATA.zh-CN.md)核对 API、图谱边及离线包。

## 发行与后续

[上一周期](ENTOMOGENESIS-FINAL-REPORT.zh-CN.md)以 CLOSED_WITH_ACCEPTED_EXCEPTION 关闭。v0.2 生产 LCP 的 2880 与 2580 ms 失败记录保留。软件发布使用自动化复核，未取得外部专家签署。浏览器脱机时只能使用已缓存照片。主要回归修正包括将旧练习入口精确定位至学习进度，并将展示目数与发行清单核对。

v0.9.0 发布时建议 v1.0.0 优先补齐受限类群和有阶段注释的图像，建立可移植的练习配置与历史备份，扩大同科属级检索表，记录拓扑证据的取样与更新历史，并用真机抽查低速网络、屏幕阅读器与缓存回收后的体验。
