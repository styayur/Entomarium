# v0.2 旧版教学语料与比较题复核

2026-12-26 至 27 日（UTC+8），以 `v0.1.0` 的 `6d52321` 为对照。复核由改造观察工作台的工程代理执行，与新图谱的数据编制和出题程序修改分开。复核包括阅读代码、公开资料交叉核对和观察实图。未取得独立昆虫分类专家的签字。结论限于教学内容、图中结构可见性和已给分类记录之间的一致性。没有据此重新鉴定物种。

## 范围与判断

- 通读 `pipeline/knowledge.py` 旧版 28 个分级条目、12 张目级卡、12 组辨析、简化检索，以及 `pipeline/quizzes.py` 和 `pipeline/confusable.py`。保留旧词条 ID，旧版速查表与新图谱有内容重叠，数量不相加。
- 逐一查看基线全部 40 张带 `pair` 的缩略图。另看 25 张馆藏候选图及新增的 `med:774926649`，其中 4 张另用较大 WebP 核对遮挡和触角。此次查看的范围不包括全部馆藏图，也不能替代逐物种和逐照片的专家审核。
- 基线 40 道比较题中，7 道的两个选项 ID 完全相同。蛱蝶科和夜蛾科均属鳞翅目，萤科和花萤科均属鞘翅目。这 7 道的媒体编号分别为 `777984641`、`777946270`、`777898425`、`777868701`、`777237630`、`777756114`、`777222195`。原先仅检查答案在选项中无法发现此问题。修订后只有在两科的给定范围内才问照片记录属于哪一科。科名不作为未知照片的无限定鉴定结论。
- 旧版 `beetle_vs_bug` 和 `cicada_vs_katydid` 各只有左侧两张照片。比较组应要求两侧都具备可用的证据图。分类检索遇到非精确匹配时也不能把第一条搜索结果当成指定科或属。
- 旧版双翅目形态选择题同时出现“大复眼”“刺吸”和“一对功能翅”，其中不止一项能描述部分双翅目。修订目级卡的首条线索，优先组合有区分力的结构。其他目也有相似结构，题目仍限于典型类群。旧版检索保留兼容结构，并增设证据不足出口，全程答否不再直接落入蜚蠊目。

## 图像取舍记录

编号均为 iNaturalist 照片 ID，可由馆藏 `media_id` 的 `med:` 后缀或 `source_photo_id` 定位。图像取舍只限制用于哪类练习，合法原始馆藏仍按原许可证留存。

|观察结果|处理建议|
|---|---|
|777898425 为幼虫，777946270 主体太小，777868701 主要呈现尾端|成虫触角比较仅选 777984641 及 777911290 等能观察到成虫特征的照片。夜蛾科图中有标尺，可能产生背景记忆偏差，需要更多独立照片验证迁移|
|777756114 中头部和前胸背板几乎重叠|优先使用 777237630 对照 777949050 或 777222195，避免依据被遮住的头部推断|
|777890077、777855362、670064009、644756307 未显示可比的两对翅|改用腰部和触角作为观察重点。仅有翅型可比较前后翅长度|
|777720925 失焦，777625388 仅露出砂中部分身体，777890077、776511867、776202186 主体细小，776296043 有枝条遮挡，777417605 是正面头部特写|上述图片不宜作为依赖全身结构的单图判别题。可替换熊蜂和泥蜂照片为 777864994 及 774926649|
|基线缺少蝽科和螽斯科右侧对照|馆藏 777102038 可见盾片及翅端，777725280 可见细长触角和后足。优先使用这些已署名照片|

## 核对资料及修订位置

链接用于追查事实。未复制外部插图或检索表。地区性推广资料只支持该组教学示例，不据此宣称全球所有近缘类群均满足同一条件。

|对应内容|依据与修订|
|---|---|
|触角与足|[南开大学课件第 23 页](https://swsyzx.nankai.edu.cn/_upload/article/files/b1/a0/f31fb7944001a582d439daf31df7/41736944-3eaa-4e52-8136-85850c4ba5ee.pdf#page=23)、[NC State 触角](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/)及[足](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/)区分具芒状与刚毛状，纠正 serrate、raptorial 及 cursorial 释义。工蜂花粉篮参考 [Purdue](https://ag.purdue.edu/department/extension/ppp/resources/ppp-publications/mobile/ppp-116-pol-91.html)|
|蜜蜂、食蚜蝇、蜂虻、熊蜂、食虫虻、泥蜂|[NC State 膜翅目](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/)、[口器](https://genent.cals.ncsu.edu/bug-bytes/mouthparts/)、[双翅目](https://genent.cals.ncsu.edu/insect-identification/order-diptera/)、[食虫虻](https://entomology.ces.ncsu.edu/biological-control-information-center/beneficial-predators/robber-fly/)与[加州大学蜂虻资料](https://ucanr.edu/blog/bug-squad/article/bee-flies-pollinators-bad-reputation)支持翅钩、平衡棒、触角和口器差异。移除“只有一对足可见着地”、广泛社会性及把工蜂运粉结构泛化的描述|
|蝴蝶、蛾、胡蜂与透翅蛾|[鳞翅目](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/)、[蛱蝶科](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-nymphalidae/)、[夜蛾科](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-noctuidae/)及[透翅蛾科](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/)用于核对前足、触角和部分透明的窄前翅。删去对微蛾鳞片稀少的笼统表述和触碰翅面的提示|
|萤与花萤|[Oklahoma State](https://extension.okstate.edu/fact-sheets/an-introduction-to-fireflies)、[Virginia Tech](https://ag-pest-advisory.vaes.vt.edu/predator-profile-leatherwings-soldier-beetles/)及[明尼苏达大学](https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/soldier-beetles)支持比较背面头部外露程度。不能仅凭未见闪光排除萤科|
|甲虫、蝽、蝉与螽斯|[鞘翅目](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/)、[半翅类喙的位置](https://genent.cals.ncsu.edu/bug-bytes/hemipteroids/)、[直翅目](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/)、[佛罗里达大学螽斯资料](https://blogs.ifas.ufl.edu/escambiaco/2025/09/24/weekly-what-is-it-katydids/)支持分节喙和前翅、触角、后足等差异。移除全目喙从头前方伸出的错误前提|
|蜻蜓与蚁蛉|[蜻蜓目](https://genent.cals.ncsu.edu/insect-identification/order-odonata/)、[脉翅目](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/)及[Texas A&M 蚁蛉](https://texasinsects.tamu.edu/neuroptera/antlion/)用于核对触角、翅基和脉序。不用相对体长或单一停栖姿势断定身份|
|蚂蚁与白蚁|[Penn State](https://extension.psu.edu/eastern-subterranean-termites)支持比较腰部、触角和有翅型的翅长。[NC State 蜚蠊](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/)关于前胸背板的表述限于典型蜚蠊。本项目维持 iNaturalist 的目级归属|
|螳螂与螳蛉|[螳螂目](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/)和[螳蛉科](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/)均可有长前胸与捕捉足，静态图不能证明头部摆动幅度|
|蠼螋、隐翅虫与竹节虫|[革翅目](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/)支持检查腹末尾铗。[竹节虫目](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/)包括枝状和宽扁叶状体型。加入遮挡与例外说明|
|书目|依据[出版方目录](https://www.cengage.com/c/borror-and-delong-s-introduction-to-the-study-of-insects-7e-johnson-triplehorn/9780357671276)把 Borror and DeLong’s Introduction to the Study of Insects 所列版本改为第七版。本次只核对书目信息|

## 重现边界

在 `v0.2.0` 的独立检出目录中安装该版依赖后，从根目录执行 `python -m pipeline.build`、`python scripts/verify-release.py` 及 `python -m unittest discover -s tests`。构建验证同一候选集内的答案、媒体和标签引用，不能替代读取文献或观察照片。另对兼容检索做深度遍历，13 个问题与 13 个终点（含未定目）均可达且没有回环。检查了 12 张目级卡的双语列表长度及首条线索的文本唯一性。文字不同不等于自然条件下的唯一鉴定依据。
