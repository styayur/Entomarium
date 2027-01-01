# v0.2.0 形态图谱独立复核

复核日期为 2026-12-26 UTC。由未参与原图谱和原校验器编写的 Codex 代理执行。代理参与了工作台开发，并在独立检查后按发现修订了图谱与校验器。下文区分初审和修订自测，范围仅含图谱内容、校验代码及检索数据流。没有昆虫分类学专家签名，不具备仓库人工批准效力。

## 结论与适用范围

12 条成虫检索问题可用来提出、比较和复查目级候选。其中特别容易误判的是螳蛉与螳螂，以及覆翅隆起的蟋蟀与甲虫。照片上仅能辨认一部分结构时，应保留“不确定”或“无法观察”。卵鞘、蜕壳和未成熟个体可用于观察局部结构，不能据此套用成虫组合。复核发现的具体问题及处置见下文。

## 核对方法

- 初审对象为 图谱源文件 的 SHA-256 `379f918cfc195ee5e61e5c3904d4f8d2258e2a9c8a59e1c895b7dec004cece17` 和 校验器 的 SHA-256 `3adbb1f42756a6dcd6d6523a56c5d58b70073a75bfb9a05cdde7ac39c7c9916c`。初审时 `app/public/data/atlas.json` 解析后与源文件相等。
- 逐项检查 87 条词条的结构和适用范围。重点比对 12 条检索问题、正反例及例外。28 个引用中，23 个取到页面或文档内容，另外 5 个通过同一原始网址的搜索索引核对相关段落，分别为 `scale`、`ort`、`odo`、`neu`、`nc`。索引可能滞后，不能据此承诺实时可达。未对全部辅助词条的每个译名、例句和文献做专家级逐句审定。
- 按 `media_id` 从发行清单查找 `files.full_webp`，逐个读取全图字节并重算 SHA-256，与各热点逐条比对。151 张唯一全图、210 条记录均匹配。用独立浏览器页面解码实际全图，在像素坐标 `(x × 宽, y × 高)` 叠加半径 `r × min(宽, 高)` 的圆，按源文件顺序每页最多 20 处，逐一检查 11 页局部视图。对翅的叠合边界、触角末端、平衡棒位置和非成虫材料等另看全幅。此方法检验圈内结构是否可辨，不能把数据库分类当作该处可见的依据。
- 37 个词条有局部图。40 处关联 8 个参与检索的词条，另 170 处为辅助定位。下表的数字只统计同一 `trait_id` 的热点，包含趋同反例和仅呈现部分结构的材料。没有直接热点的 4 条仍有资料及文字说明，不能将其计入完整组合的实图示例。

## 逐条判读

下表中的数字编号均省略 `med:` 前缀。通用依据见 [NC State 成虫形态速查表](https://genent.cals.ncsu.edu/wp-content/uploads/2015/05/SpotID2.pdf)，只采用相关形态描述。

| 典型形态与词条 | 热点数 | 证据与使用边界 |
| --- | ---: | --- |
| 革翅目 `forceps` | 9 | 777331946 可见一对尾铗。要确认腹末着生，不能用弯度推定性别或成虫身份。[澳大利亚博物馆的发育说明](https://australian.museum/learn/animals/insects/earwigs/) |
| 鞘翅目 `elytra` | 13 | 777983242 示硬翅盖。777753615 的纵纹隆起覆翅可混淆，后者只标了覆翅外形和口须。若硬度、接缝和足均看不清，保留疑问。[北卡罗来纳州直翅目资料](https://auth1.dpr.ncparks.gov/orth/view.php?checklist_number=163.0)与[密苏里州口须描述](https://mdc.mo.gov/discover-nature/field-guide/handsome-trig-red-headed-bush-cricket) |
| 双翅目 `haltere` | 1 | 777923207 的翅基后侧有浅色膨大末端，基部部分被遮。位置和形状符合平衡棒，黄色本身没有诊断力。侧照还应检查飞行翅重叠。[NC State 双翅目](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) |
| 鳞翅目 `scales` | 0 | 777984524 可辨触角与翅外形，普通色斑不足以证实扁平鳞片。避免由花纹代答。[鳞翅目](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/)和[鳞片释义](https://genent.cals.ncsu.edu/glossary/?dir=2&name_directory_startswith=S) |
| 半翅目 `beak` | 0 | 777916383 标示半鞘翅和小盾片。还需独立看见喙才符合此蝽型，不能据此否定其他半翅类。[NC State 异翅类](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) |
| 膜翅目 `waist` | 1 | 777927634 可对照细腰、大颚和膝状触角。叶蜂可广腰，拟蚁蝽可有假腰。[膜翅目口器](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/)和[拟蚁类辨析](https://australian.museum/learn/species-identification/ask-an-expert/what-do-ants-look-like/) |
| 螳螂目 `raptorial` | 4 | 对照 777852712 与脉翅目 777423970。螳蛉也可同时具有三角头、长前胸和折合前足。若透明翅有密网脉、缘脉分叉，须复核脉翅目。[明尼苏达大学](https://entomology.umn.edu/wasp-mantidfly)、[NC State 螳蛉科](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/)和[澳大利亚博物馆](https://australian.museum/learn/animals/insects/praying-mantises-order-mantodea/) |
| 直翅目 `saltatorial` | 1 | 777884671 有粗大后足腿节，未见发达成翅，只能示范足。成虫规则还要求检查覆翅，短翅型不宜强判。[NC State 直翅目](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) |
| 蜻蜓目 `odonate` | 0 | 777971630 可见网脉和翅痣。需另查翅数与感官，触角未见不能直接判为短。[NC State 蜻蜓目](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) |
| 脉翅目 `lacewing` | 0 | 777119567 可检查网脉。前缘横脉与外缘分叉应分别核查，不能要求草蛉的前缘横脉全部分叉。[NC State 脉翅目](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/)和[前缘横脉差异](https://ask.ifas.ufl.edu/publication/in382) |
| 竹节虫目 `stick` | 4 | 777879893 可看细长躯干。前胸与中胸长度需依足的着生处判断，另查捕捉足。叶状型不适用。[NC State 多新翅类](https://genent.cals.ncsu.edu/bug-bytes/orthopteroids/) |
| 蜚蠊目 `shield` | 7 | 777927283 可看宽背板及其与头的关系，须结合背面体形。该组合不覆盖白蚁。[NC State 多新翅类](https://genent.cals.ncsu.edu/bug-bytes/orthopteroids/) |

## 发现与处置

1. 初审应用中，777826162、777758545、777266647、777260432 是卵鞘，777392127 显示透明蜕壳，777884671 疑似若虫。这六条阶段均为空，当时均能进入成虫检索和题库。已移交主线排除相应入口，保留形态材料及原始阶段信息。另 777675454 与 776673306 已标若虫，触角词条的适用范围已纳入若虫，并补充[发育阶段资料](https://genent.cals.ncsu.edu/bug-bytes/morphogenesis/)。
2. 777882261 与 777119567 的触角有一段细线可见，末端不完整。按原词条的排除条件，已改标“触角”。777984524 的前翅原圆心邻近两翅叠合边界，已移到画面左下方单独外露区域，归一化圆心为 (0.22, 0.681)，半径为 0.052。重新叠加检查这 3 处，圈内分别可辨触角局部和外露前翅。
3. 螳蛉可能满足螳螂检索问题的整组条件。中英文词条及提示已提醒在发现透明网脉翅、翅缘分叉时保持不确定并检查螳蛉，不能把单个肯定答案视为专属性证据。

## 检索和验证器复验

本轮修订后，[源图谱](https://github.com/styayur/Entomarium/blob/v0.2.0/data/morphology/atlas.json) SHA-256 为 `2ac5fa7f48cfc12bbf4d66ec0ebfeeba4e9bdadbdd7a48dc9015d2668bdd6ec3`，[校验器](https://github.com/styayur/Entomarium/blob/v0.2.0/pipeline/atlas.py) SHA-256 为 `3868f819ec65b53b68a7497a916ccbe8f11e039fd0c14b7528b9336249ca4d73`。条目与图像总量未变。以上两个修订后摘要可在 `v0.2.0` 核验。该标签含 8 项图谱测试，下文的 7 项是复核当时的测试数。

- 运行 `python -B -m unittest tests.test_atlas -v`，初审及修订自测各 7 项通过。另用内存副本将检索词置为未核验、降为辅助或将热点设为待核，均被 `validate_atlas` 拒绝。该校验器只允许预登记的目与词条组合，检查双语非空和证据引用存在，照片绑定使用清单中的哈希。全图字节另由测试和本次独立读取复算。
- 在初审副本中把 `club` 提级为 `supporting`，原校验器会放行，配套的 `test_teaching_scope` 则要求集合精确相等。修订版校验器同步实施集合相等检查，实测拒绝 `club` 提级及 `forceps` 降级。把 `key.haltere` 的问题换成无关双语句子、或将同一热点移动到合法坐标 `(0.025, 0.02)`，仍需借助语义和图像复核才能识别。未将这些测试改动写入数据。文本或坐标变更后需要重新比对来源和图像，即使全图文件不变。
- 在 Node 中直接加载 [候选逻辑](https://github.com/styayur/Entomarium/blob/v0.2.0/app/src/core/key.ts)，检查 81 条回答路径。全否、全不确定、全无法观察均无支持结果，后两种保留 12 个待观察项。逐个肯定且其他不确定的 12 条各保留 1 个支持和 11 个待观察。两项肯定且其余否定的 66 种组合都保留两个候选。这些路径仅用于检查支持、保留与排除语义，无法据此估计野外识别准确率。
- `source-checked` 和 `visual-checked` 的有效性依赖具体复核记录。许可链、分类身份、全部未标注照片的发育期、独立清洁检出以及生产部署验收另行核查。
