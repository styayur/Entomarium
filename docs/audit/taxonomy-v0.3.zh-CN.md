# 分类核查与判定边界

iNaturalist 为本馆展示骨架。以稳定的分类 ID 连接照片、祖先和名称，保留原始物种标签和争议状态。检索按字母、中文俗名、历史显示名、作者串和独立名录中的异名查找。库内没有同一接受种键的两个已对齐节点。未对鉴定结论作自动重新赋名。322 个种名中 303 个有物种层级的照片记录。

## 外部名录与许可

[Catalogue of Life 2026-08-26 XR](https://doi.org/10.48580/dgyy9)，ChecklistBank 固定数据集 316165，GBIF 清单 7ddf754f-d193-4cc9-b351-99906754a03b。[署名和处理说明](https://github.com/styayur/Entomarium/blob/v0.3.0/data/taxonomy/col-source.json)适用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，允许商业和衍生用途，随数据继续保留署名、许可及处理说明。原照片和 iNaturalist 记录各自独立授权。名录核对由代理执行，没有昆虫学专家签字。

GBIF v2 按动物界、昆虫纲和物种双名逐项查询。冻结[逐名投影](https://github.com/styayur/Entomarium/blob/v0.3.0/data/taxonomy/col-match.jsonl)保留返回目标、备选键、打分和冲突原因。自动交叉核对要求精确匹配、100 分、种级接受键、动物命名规则、作者和所比谱系一致，同时排除冲突、平台标记与同名异目标。该分数不是鉴定概率。Phasmida 只在显示层对应 Phasmatodea，均为 47198，绝不重复计目。

对符合条件的 262 条再按固定版接受键请求明确的同型和异型异名。261 个响应可读。Yersiniops newboldi 的 7FZL4 三次请求未取得可用结果，不录入异名，也不推断没有异名。排除误用、作者缺失、非种级、同拼写歧义、与本馆原名碰撞及未精确指向父键的记录。[异名记录](https://github.com/styayur/Entomarium/blob/v0.3.0/data/taxonomy/col-synonyms.json)保留原键、作者、异名类型和目标。离线构建对输入哈希、接受键、命名状态和孤立引用检查。更新需在隔离目录逐条复查，scripts/check-synonyms.py 与 scripts/freeze-synonyms.py 仅用于新快照准备，不在常规生成流程访问外部 API。

## 成虫比较

[七组分支](https://github.com/styayur/Entomarium/blob/v0.3.0/data/taxonomy/family-key.json)各有两种典型形态。已核对 14 个源照片的阶段、科、目、原图哈希及影像可见性，并由独立代理复视。补充了天蛾翅端渐窄、盲蝽楔片和蜻蜓复眼接触范围提示。每侧均可追溯图源与材料限制。两条正向结果只指向限定比较内的候选科。不确定、看不到或都不符合时保留目。文字据原资料改写，正文链接随记录保存。没有由此放开任何照片的判科出题授权。

## 首选、备选与本地显示名

以 [v0.2.0 媒体清单](https://github.com/styayur/Entomarium/blob/v0.2.0/data/media/media.json) 为基线复算，652 张图中 644 张有种名，分属 303 个本地种。此处统计早于 [v0.3 补图](intake-v0.3.zh-CN.md)，不含新增的 97 张。带种名的图片与分类表的种名和目名一致。303 种中 248 条仅名称和所比谱系一致，55 条留待复核。没有种级断言的 8 张未用于拼接种名。复合群 61524 与同名种 1470430 分开。

- 全库 322 种得到 308 个不同的首选种级目标键。有图的 303 种得到 290 个不同的首选种级目标键，其中包含异名与变体。没有多个本地 ID 共用同一个首选种级目标键。首选中有目级祖先的均与 iNaturalist 对应，1 个仅至纲的结果不能据此判断其目。
- 将精确或规范名相同的备选也纳入后，唯一重合是 6DHBK。*Doru lineare* 307016 的首选为 [NG4NR](https://api.checklistbank.org/dataset/316165/nameusage/NG4NR)，作者为 Eschscholtz，1822。另一用法 Burr，1910 对应 [6DHC7](https://api.checklistbank.org/dataset/316165/nameusage/6DHC7)，指向本地 335483 的首选 [*D. taeniatum* 6DHBK](https://api.checklistbank.org/dataset/316165/nameusage/6DHBK)。[Dermaptera Species File](https://dermaptera.speciesfile.org/otus/888605/overview) 并列接受两种的相应用法，保留不同本地 ID。复看两种的 5 张缩略图可见革翅目型腹末，未做种级重鉴。
- [*Nemobius sylvestris* 362296](https://orthoptera.speciesfile.org/otus/833528) 首选直翅目 46882，另有暂定接受的鞘翅目候选 9GST6。后者的作者行重复，固定版查询返回 404。复看 3 张缩略图和 775574006 全图，外形与蟋蟀相符。[*Conocephalus dorsalis* 335582](https://orthoptera.speciesfile.org/otus/843117/overview) 无在用的种级配图。动态接口只定到纲，直翅目候选 XPYG 可由固定版查到，鞘翅目备选 MY74R 返回 404。仍保留这两个异目备选的原始状态，不根据备选重分类。
- 335 个节点的 ID 和等级相符，发布的祖先 ID 与 iNaturalist 一致。唯一名称处理是将 47198 的 Phasmida 显示为 Phasmatodea，涉及目节点和 22 个种的目级祖先。[NCBI 7020](https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=7020&mode=Info) 亦关联这两个称法。主构建按 ID 正规化。初查旁表 `data/taxonomy/order_ids.json` 少此项，反馈后复查已列入 12 目。

## 四条首选异名

使用记录与指向关系均由 [固定目录](https://api.checklistbank.org/dataset/316165) 的逐键响应复核。接受键属于名录版本。本地二名字符串没有作者，不自动据此合并或替换。

| 本地 ID | 匹配到的名录用法 | 该用法指向 | 需注意 |
| --- | --- | --- | --- |
| 126101 | [*Tuxentius melaena* (Trimen, 1887)](https://api.checklistbank.org/dataset/316165/nameusage/TMLST) | [*Castalius melaena*](https://api.checklistbank.org/dataset/316165/nameusage/RNRM) | 属不同。 |
| 321826 | [*Rhagio tringarius* Panzer, 1794](https://api.checklistbank.org/dataset/316165/nameusage/SBH5K) | [*Chrysopilus vitripennis*](https://api.checklistbank.org/dataset/316165/nameusage/C2CTS) | 有严重同名误并风险。[荷兰双翅目清单](https://diptera-info.nl/infusions/checklist/view_family.php?fam_id=55) 另有 Linnaeus，1758 用法。GBIF 旧骨架给出 *R. tringaria* (Linnaeus, 1758) 的变体候选。 |
| 1352453 | [*Cosmodela aurulenta* (Fabricius, 1801)](https://api.checklistbank.org/dataset/316165/nameusage/6B89Z) | [*Cicindela (Cosmodela) aurulenta*](https://api.checklistbank.org/dataset/316165/nameusage/V8D7) | 属和亚属处理差异，科也从 Cicindelidae 变为 Carabidae。 |
| 1720814 | [*Megachile maculariformis* Cockerell, 1907](https://api.checklistbank.org/dataset/316165/nameusage/8S6FN) | [*Megachile chrysopyga*](https://api.checklistbank.org/dataset/316165/nameusage/6R8H4) | 同属不同种加词。 |

