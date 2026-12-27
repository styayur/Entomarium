# v0.6 双语形态说明的证据复核

2026 年 12 月 27 日逐项核对 12 个目的 43 组双语特征和 12 组限制、28 个术语及 12 组易混比较。每对中英文共用一个稳定编号。共 95 项，其中 36 项订正或收窄。关联 74 种图谱术语与 56 个来源。12 个目的主要检索结构均能追溯到对应卡片中的特征。

这些记录支持教学层面的形态与发育概述。`source_checked` 说明已对照指定来源，`teaching` 限定使用范围。没有据此推定任何单张标本图的物种、鉴定置信概率、生态位置或行为。复核由软件代理完成，未取得分类专家签署。

## 取证和隔离

- 逐页核对院校教材、博物馆及自然资源部门的特征描述。55 页保存查阅日期及响应内容 SHA-256，正文只保存在本地临时缓存。另 1 页由浏览工具核对[俄克拉荷马州立大学的萤科介绍](https://extension.okstate.edu/fact-sheets/an-introduction-to-fireflies)，定位至 Fireflies, Lightning Bugs or Glowworms 一节。其直连请求受限，未生成 HTTP 摘要。
- 个别原链接已迁移。德州农工大学旧蚁蛉页面返回站点首页，故改用[密苏里州保护部的成虫资料](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults)。触角末端可弯曲，未保留固定的屋脊状停翅断言。
- NC State 的 [Homoptera 教学资料](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/)只用于蝉和蚜虫的喙基位置及翅质。旧类群名不进入分类树。[蜚蠊页](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/)只支持典型蜚蠊外形。白蚁的目级归属和念珠状触角另据[佛罗里达大学资料](https://ask.ifas.ufl.edu/publication/IN278)。不借这条目级资料修改任何科名或标本标签。
- 对于无法支持的旧表述，先从发行卡片中撤下原句，仅在审计表中保留供追溯的差别和原始摘要。包括未经细化的雌萤退化鞘翅例、猎蝽类比、所有开掘足宽扁具齿及雄蛾常具羽毛状触角等。其余订正涉及翻译范围、可观察结构和例外。未为原句补配推测性教材章节。
- 图谱词号用于定位相邻结构和发育阶段。奔跑、开掘与游泳足关联具体足节，职能和行为另据腿部适应与运动资料。双翅目口器中的 sponge 只指舐吸例，刺吸例见相关口器资料。食性以取食记载为准。一个结构不足以推断物种取食、发育或拍摄时是否正在进行该行为。
- 历史题库使用的每目首条特征保留原有文案，适用条件见下表。常见翅型默认指典型有翅成虫，不能泛化至每一虫态或无翅型。原标本 ID、识别标签及受限对象均未在此复核中调整。

## 订正记录

本表左栏的旧文仅供审计。原句及订正句均以包含双语和相关字段的摘要锁定。英文独立订正或术语等级调整在表中单列差异。

| 编号 | 原表述 | 订正后 | 原因 |
|---|---|---|---|
| claim.order.lepidoptera.proboscis | 虹吸式口器常卷曲 | 许多成虫具有虹吸式口器，喙在静息时常卷曲 | 指出卷曲是静息时的常见状态，保留非虹吸式例外。 |
| claim.order.lepidoptera.metamorphosis | 完全变态（卵-幼虫-蛹-成虫） | 完全变态（卵、幼虫、蛹、成虫） | 中英文均列出四个阶段。 |
| claim.order.lepidoptera.prolegs | 幼虫多为毛虫具腹足 | 毛虫腹部常有肉质腹足 | 避免把腹足概括到所有幼虫。 |
| claim.order.lepidoptera.exceptions | 蛾类触角未必棒状；部分类群鳞片稀少。 | 蛾类触角可呈丝状或栉齿状。透翅蛾的部分翅区缺少色鳞。 | 把翅面鳞片稀少落实到可核查的透翅蛾局部翅区。 |
| claim.order.hymenoptera.exceptions | 锯蜂为广腰无细腰；工蚁/部分种类无翅。 | 锯蜂腰部宽。工蚁无翅，不能用翅钩判断。 | 英文 many castes 与中文工蚁范围不一致，两端明确区分两类例外。 |
| claim.order.coleoptera.hindwings | 后翅膜质折叠其下 | 发达的膜质后翅静息时常折叠在鞘翅下 | 限制到具有发达后翅的种类。 |
| claim.order.coleoptera.exceptions | 部分甲虫鞘翅短或退化（如隐翅虫、萤火虫雌虫）。 | 隐翅虫的短鞘翅常露出多节腹部。花萤的鞘翅可较柔软。 | 旧文把部分雌萤的无翅与短鞘翅混在一起，中文还漏掉种类限制。删除该泛化，保留有文献的短鞘翅与柔软鞘翅例。 |
| claim.order.diptera.development | Complete metamorphosis with legless larvae | Complete metamorphosis with larvae lacking thoracic legs | 用足的着生位置区分真正的胸足和其他突起。 |
| claim.order.diptera.exceptions | 平衡棒细小需放大观察；部分种类翅退化。 | 平衡棒小，放大有助观察。有些成虫无翅，如羊虱蝇（Melophagus ovinus）。 | 小结构并非总要借助放大设备。无翅例落实到羊虱蝇。 |
| claim.order.hemiptera.development | 不完全变态 | 典型发育为不完全变态 | 本科普卡只描述典型发育模式。 |
| claim.order.phasmatodea.legs | 足的形态随类群而异 | 许多竹节虫的足节细长，部分叶形种类足侧有宽大的突起 | 用可观察到的足节轮廓替换空泛的形态可变。 |
| claim.order.neuroptera.exceptions | 成虫与蜻蜓均网脉，区别在触角、翅姿与停栖姿态。 | 与蜻蜓目都可有网状翅脉。比较触角与翅前缘横脉，停栖姿态只作辅助。 | 停栖姿态重复且并非稳定分界，明确触角与前缘横脉的组合。 |
| claim.order.dermaptera.forewings | 前翅短革质（覆翅） | 有翅成虫的前翅通常短而革质 | 限定有翅成虫。 |
| claim.order.dermaptera.hindwings | 后翅扇状折叠 | 发达的后翅可呈扇状折叠 | 限定后翅发达的成虫。 |
| claim.order.dermaptera.exceptions | 部分种类尾须不明显；无翅种类也存在。 | 少数种类尾须未形成明显的钳。也有无翅种类。 | 尾须可见性与形态是否发达是两个问题，区分尾铗与尾须。 |
| claim.trait.wings.scaled | 蝶蛾翅面通常密布重叠的鳞片。透翅蛾可有大片透明翅区。 | 多数蝶蛾的翅面覆盖细小的鳞片。透翅蛾的透明翅区可缺少色鳞。 | 透明翅区只说明色鳞的覆盖情况，避免由透明推断完全无鳞。 |
| claim.trait.wings.elytra | 前翅角质化为鞘翅，是鞘翅目定义特征；飞行时后翅自鞘翅下伸出。 / defining-for-Coleoptera | 甲虫通常有硬化的前翅，静息时在背部中线相接。隐翅虫的鞘翅常很短，花萤的鞘翅较柔软。 / common-not-universal | 移除无条件定义与飞行方式的推论。 |
| claim.trait.wings.hemelytra | 基部革质端部膜的半鞘翅见于多数异翅类，但非全部半翅目（如蝉、蚜为均质膜翅）。 | 许多异翅类前翅基部革质、端部膜质。蝉也属于半翅目，翅通常通体膜质。 | 避免将均质膜翅泛化到所有蚜虫，给出蝉的对照。 |
| claim.trait.wings.halteres | 后翅退化为一对平衡棒是双翅目定义特征。 / defining-for-Diptera | 典型有翅双翅目成虫的后翅特化为平衡棒。先辨认前翅与后方的小棒，再核对翅数。 / common-not-universal | 说明平衡棒是特化后翅并要求明确着生位置。 |
| claim.trait.wings.two_pairs | 多数有翅昆虫具两对翅。 | 两对翅分别着生在中胸和后胸。翅重叠时，照片中露出的翅数可能偏少。 | 给出两对翅的着生位置与重叠限制。 |
| claim.trait.wings.roofed | 静止时翅斜覆背部，多见于部分蛾类与直翅目。 | 静息时两侧翅斜向下覆盖背部，形似屋脊。蝉和一些螽斯可见这种姿态。 | 旧例仅笼统提及蛾类与直翅目，换成有直接姿势记录的蝉与螽斯。 |
| claim.trait.antennae.clavate | 端部膨大成棒，常见于蝶类，但蛾类多为丝状或羽状——不可单凭棒状判定为蝶。 | 触角逐渐向末端加粗。许多蝶类触角末端膨大，部分蚁蛉也有棒状触角。 | 强调渐粗与突然膨大有别，示例替换宽泛的羽状例。 |
| claim.trait.antennae.plumose | 常见于雄性蛾类及部分蚊类。 | 触角轴上的长毛形成羽毛状轮廓。栉齿状触角则有成排的梳齿状分支。 | 旧文将雄蛾的栉齿状分支与轴上的长毛混用。改用形态定义并指明与栉齿状的辨别点。 |
| claim.trait.antennae.serrat | 见于部分甲虫。 | 触角的一侧呈锯齿形，部分叩甲可见。 | 添加可观察结构与明确的叩甲例。 |
| claim.trait.antennae.moniliform | 节呈珠状，见于白蚁等；有翅白蚁常念珠状、有翅蚂蚁多为膝状，可作辅助区分。 | 触角各节近似小珠，白蚁常见。与蚂蚁比较时还要检查腰部。 | 避免有翅蚂蚁无条件膝状，中英文统一限定。 |
| claim.trait.legs.raptorial | 前足特化为捕捉猎物的螯状结构，是螳螂的强特征（部分猎蝽亦趋同）。 / defining-supporting-Mantodea | 前足可抓握猎物，常见于螳螂。螳蛉也有捕捉足，需比较成虫的翅。 / common-not-universal | 删除未核查到具体例证的猎蝽类比和笼统的螯状表述，换成文献确证的螳蛉。 |
| claim.trait.legs.natatorial | 扁平如桨，见于水生甲虫等。 | 部分水生甲虫的中足或后足扁平，划水时像桨。 | 指出扁平处及足的着生位置，限制到有适应的水生种类。 |
| claim.trait.legs.fossorial | 宽扁具齿，适于掘土。 | 适于挖掘的足。蝼蛄用前足掘土。 | 宽扁具齿并非所有开掘足都可核实，改用明确的足位与例子。 |
| claim.trait.legs.corbicula | 蜜蜂工蜂用后足胫节外侧的花粉篮运粉。部分蜂类用毛刷等其他结构运粉。 | 蜜蜂工蜂用后足的花粉篮运送粉团。要看清承载结构，不能只看散落的花粉。 | 保留可核查的工蜂后足和粉团，避免仅凭花粉推断携粉结构。 |
| claim.trait.body.compound_eyes | 多数成虫具复眼。 | 许多成虫头部两侧有复眼，每个复眼由许多小眼构成。 | 将缺乏分母的频率改写为可实查的结构。 |
| claim.trait.body.wasp_waist | 腹基部缢缩成细腰见于针尾部多数，但锯蜂等广腰亚目无细腰——不可谓所有膜翅目皆细腰。 | 细腰亚目（Apocrita）的躯体有明显腰部缢缩。锯蜂同属膜翅目，腰部宽。 | 中文针尾部仅指 Aculeata，与英文 Apocrita 层级不同。改用细腰亚目和锯蜂的对照。 |
| claim.trait.body.ovipositor | 雌性产卵结构，部分特化为螫针或刺器。 | 产卵器是雌虫用于产卵的结构。在部分膜翅目中，它已特化为螫针。 | 将螫针例限定到膜翅目内部分雌虫。 |
| claim.trait.body.sclerite_pattern | 体色与斑纹极易趋同（拟态），不可单独用于定目。 | 透翅蛾可有类似胡蜂的色带。仅凭体色和斑纹不足以定目。 | 用有出处的拟态实例替换极易趋同的频率推断。 |
| claim.comparison.wasp_vs_clearwing | 胡蜂腹基部缢缩，前后翅以小钩连接。透翅蛾常有部分透明的窄前翅，外形酷似蜂。小钩或鳞片看不清时，不能凭黑黄条纹定目。 | 胡蜂腹基部缢缩，前后翅以小钩相连。透翅蛾前翅常窄，翅上可见透明区，尤以后翅为明显。小钩和鳞片看不清时，黑黄条纹不足以定目。 | 透翅蛾透明区常在后翅，不能笼统限定为窄前翅的透明区。 |
| claim.comparison.dragonfly_vs_antlion | 蜻蜓复眼大，触角极短。蚁蛉成虫触角明显，末端常膨大，停栖时翅多呈屋脊状覆在背上。两者都有网状翅脉。 | 蜻蜓复眼大，触角极短。蚁蛉成虫触角较明显，末端可膨大或弯曲。两者都可见网状翅脉，单看翅脉密度不能区分。 | 部分蚁蛉触角末端弯曲，屋脊状翅姿不作主要判据。 |
| claim.comparison.robberfly_vs_sphecidwasp | Robber flies have one flight pair, halteres and a facial brush of bristles. Sphecid wasps have two wing pairs and a narrow waist. Dorsal views can hide the face. | Robber flies have one flight pair, halteres and often a facial brush of bristles. Sphecid wasps have two wing pairs and a narrow waist. Dorsal views can hide the face. | 刚毛可因物种或视角不清楚，英文与中文使用同样限定。 |

## 每条断言的来源与边界

来源编号链接指向对应原始资料。词号引用同版 atlas.json。适用条件以表中的中文与发行数据中配对的英文为准。

### 各目特征

| 编号 | 当前概述 | 适用条件 | 图谱词号 | 来源 |
|---|---|---|---|---|
| claim.order.lepidoptera.scales | 两对翅覆鳞片 | 典型有翅成虫。透明翅区需另查色鳞。 | scales, two_pairs, clear_patch | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [sesiid03](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/) |
| claim.order.lepidoptera.proboscis | 许多成虫具有虹吸式口器，喙在静息时常卷曲 | 限具有发达喙的成虫，在静息时观察。 | siphon | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [mouth](https://genent.cals.ncsu.edu/bug-bytes/mouthparts/) |
| claim.order.lepidoptera.metamorphosis | 完全变态（卵、幼虫、蛹、成虫） | 需结合发育史。 | larva, pupa, adult | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) |
| claim.order.lepidoptera.prolegs | 毛虫腹部常有肉质腹足 | 毛虫腹部，勿把胸足计入。 | proleg, larva | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) |
| claim.order.hymenoptera.hamuli | 有翅成虫的前后翅常以翅钩相连 | 典型有翅成虫。需辨清后翅前缘。 | hamuli, hindwing | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) |
| claim.order.hymenoptera.mouthparts | 有咀嚼式或嚼吸式口器 | 比较成虫口器，嚼吸式以蜜蜂为例。 | chewing, lapping | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [mouth](https://genent.cals.ncsu.edu/bug-bytes/mouthparts/) |
| claim.order.hymenoptera.waist | 细腰亚目腹基部缢缩 | 仅指细腰亚目，需看躯体连接处。 | waist | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) |
| claim.order.hymenoptera.metamorphosis | 完全变态 | 发育史，含蛹期。 | larva, pupa, adult | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) |
| claim.order.coleoptera.elytra | 前翅特化为坚硬鞘翅，静止时中线相接 | 背面观察典型静息成虫。短鞘翅与柔软鞘翅是例外。 | elytra, elytral_suture | [col06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) [rove06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-staphylinidae/) [soldier06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-cantharidae/) |
| claim.order.coleoptera.hindwings | 发达的膜质后翅静息时常折叠在鞘翅下 | 后翅发达的成虫。遮挡时不可断言缺失。 | hindwing, membrane, elytra | [col06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) |
| claim.order.coleoptera.mouthparts | 口器咀嚼式 | 典型成虫，需看清口器。 | chewing, mandible | [col06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) |
| claim.order.coleoptera.metamorphosis | 完全变态 | 发育史，含蛹期。 | larva, pupa, adult | [col06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) |
| claim.order.diptera.halteres | 一对飞行前翅，后翅特化为平衡棒 | 典型有翅成虫。需区分飞行翅和平衡棒。 | one_pair, haltere, forewing | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) |
| claim.order.diptera.development | 完全变态，幼虫无胸足 | 结合发育史。足的描述只适用于幼虫。 | larva, pupa, thorax | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) |
| claim.order.diptera.mouthparts | 口器多样，如刺吸式或舐吸式 | 限成虫的取食类型举例，蚊与蝇有差异。 | sponge | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [mouth](https://genent.cals.ncsu.edu/bug-bytes/mouthparts/) [hand](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) |
| claim.order.odonata.eyes | 复眼大，触角短而细，两对翅有网状翅脉 | 翅与头部可辨的典型成虫。 | odonate, compound, setaceous, net, two_pairs | [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) [drag](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/) |
| claim.order.odonata.feeding | 成虫捕食，具咀嚼式口器 | 成虫口器与取食行为。 | chewing, mandible | [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) [drag](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/) |
| claim.order.odonata.development | 不完全变态，稚虫水生 | 典型水生稚虫。不能据单张成虫照片推断具体水域。 | nymph, wingpad | [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) |
| claim.order.orthoptera.hindleg | 后足腿节常膨大，前翅常呈革质覆翅 | 典型成虫。先辨后足与前翅。 | saltatorial, femur, tegmen | [ort](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) |
| claim.order.orthoptera.sound | 多具发音或听觉器官 | 鸣声或听觉器官因类群而异，检查足与腹部。 | foreleg_tympanum, abdominal_tympanum | [ort](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) [uwkaty03](https://hort.extension.wisc.edu/articles/katydids/) |
| claim.order.orthoptera.development | 不完全变态 | 典型若虫到成虫的发育。 | nymph, wingpad | [ort](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) |
| claim.order.hemiptera.beak | 刺吸式口器，分节的下唇包围口针形成喙 | 口器发达的取食型。需辨清下唇和口针。 | beak, labium | [hem](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) [sub06](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/) [mouth](https://genent.cals.ncsu.edu/bug-bytes/mouthparts/) |
| claim.order.hemiptera.hemelytra | 许多异翅类的前翅为半鞘翅 | 许多有翅异翅类成虫。 | hemelytra, hemelytral_membrane | [hem](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) |
| claim.order.hemiptera.development | 典型发育为不完全变态 | 典型发育，以异翅类为例。 | nymph, wingpad | [hem](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) [sub06](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/) [hand](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) |
| claim.order.mantodea.forelegs | 带刺的捕捉足，头部呈三角形且活动自如 | 捕捉足与头形可见，活动幅度需连续观察。 | raptorial, head | [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) [mantis](https://australian.museum/learn/animals/insects/praying-mantises-order-mantodea/) |
| claim.order.mantodea.prothorax | 前胸常较长 | 观察头后第一胸节。 | prothorax | [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) |
| claim.order.mantodea.forewings | 有翅成虫前翅常增厚 | 有翅成虫，分别看前后翅质地。 | forewing, tegmen | [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) [mantis](https://australian.museum/learn/animals/insects/praying-mantises-order-mantodea/) |
| claim.order.mantodea.feeding | 捕食性 | 捕食习性来自行为记载。 | raptorial | [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) [mantis](https://australian.museum/learn/animals/insects/praying-mantises-order-mantodea/) |
| claim.order.blattodea.shield | 常见类型体扁平，宽大的前胸背板遮住头部 | 典型蜚蠊成虫背面，白蚁不适用。 | shield, pronotum | [blad06](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/) |
| claim.order.blattodea.antennae | 蜚蠊常具长丝状触角 | 蜚蠊成虫，需看到多节。 | thread, antenna | [blad06](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/) |
| claim.order.blattodea.termites | 白蚁常具念珠状触角 | 白蚁触角，需看清相邻小节。 | beaded, antenna | [ter06](https://ask.ifas.ufl.edu/publication/IN278) [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) |
| claim.order.phasmatodea.form | 许多种类体形如枝条，部分体宽扁似叶 | 比较身体轮廓。拟态相似不构成确证。 | stick, leaf | [phas06](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/) [stick06](https://australian.museum/learn/species-identification/ask-an-expert/what-do-stick-insects-look-like/) |
| claim.order.phasmatodea.legs | 许多竹节虫的足节细长，部分叶形种类足侧有宽大的突起 | 比较足节整体轮廓，无需断定某一节的位置。 | leaf, stick | [phas06](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/) [stick06](https://australian.museum/learn/species-identification/ask-an-expert/what-do-stick-insects-look-like/) |
| claim.order.phasmatodea.feeding | 植食性 | 取食习性来自生活史资料。 | chewing | [phas06](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/) [stick06](https://australian.museum/learn/species-identification/ask-an-expert/what-do-stick-insects-look-like/) |
| claim.order.phasmatodea.development | 不完全变态 | 典型卵、若虫、成虫三个阶段。 | nymph | [phas06](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/) |
| claim.order.neuroptera.venation | 膜质翅前缘常有多条横脉，触角显著 | 典型成虫，重点查看翅前缘。 | lacewing, crossvein, membrane, antenna | [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) |
| claim.order.neuroptera.antennae | 触角可呈丝状或棒状 | 成虫触角，以蚁蛉为棒状实例。 | thread, club | [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) [lions06](https://ento.csiro.au/education/insects/neuroptera.html) [adult06](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults) |
| claim.order.neuroptera.metamorphosis | 完全变态 | 发育史，含蛹期。 | larva, pupa, adult | [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) |
| claim.order.neuroptera.feeding | 幼虫多捕食性，如蚁蛉幼虫 | 捕食性幼虫，以蚁蛉为例。 | larva, mandible | [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) |
| claim.order.dermaptera.forceps | 腹部末端钳状尾须 | 典型成虫，腹末两侧应可见。 | forceps, cerci | [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) [ear](https://australian.museum/learn/animals/insects/earwigs/) |
| claim.order.dermaptera.forewings | 有翅成虫的前翅通常短而革质 | 有翅成虫，辨认短前翅。 | tegmen, forewing | [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) |
| claim.order.dermaptera.hindwings | 发达的后翅可呈扇状折叠 | 后翅发达的成虫。 | hindwing | [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) |
| claim.order.dermaptera.development | 不完全变态 | 典型若虫到成虫的发育。 | nymph | [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) [hand](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) |

### 各目的适用限制

| 编号 | 当前概述 | 适用条件 | 图谱词号 | 来源 |
|---|---|---|---|---|
| claim.order.lepidoptera.exceptions | 蛾类触角可呈丝状或栉齿状。透翅蛾的部分翅区缺少色鳞。 | 成蛾触角类型与透翅蛾的局部翅面。 | thread, comb, clear_patch | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [sesiid03](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/) |
| claim.order.hymenoptera.exceptions | 锯蜂腰部宽。工蚁无翅，不能用翅钩判断。 | 分别比较锯蜂的腰与工蚁的翅。 | waist, hamuli | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [saw](https://australian.museum/learn/animals/insects/sawflies/) [ants](https://australian.museum/learn/species-identification/ask-an-expert/what-do-ants-look-like/) |
| claim.order.coleoptera.exceptions | 隐翅虫的短鞘翅常露出多节腹部。花萤的鞘翅可较柔软。 | 仅举隐翅虫科和花萤科成虫。 | elytra, abdomen | [rove06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-staphylinidae/) [soldier06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-cantharidae/) |
| claim.order.diptera.exceptions | 平衡棒小，放大有助观察。有些成虫无翅，如羊虱蝇（Melophagus ovinus）。 | 平衡棒常难观察，无翅例限羊虱蝇。 | haltere, one_pair | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [ked06](https://cals.cornell.edu/integrated-pest-management/outreach-education/fact-sheets/sheep-ked-m-ovinus-livestock-ipm-fact-sheet) |
| claim.order.odonata.exceptions | 豆娘和蜻蜓同属蜻蜓目。观察前后翅基部形状，单凭停栖时的翅姿容易误判。 | 成虫翅基清晰时比较蜻蜓与豆娘。 | broad_base, stalked | [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) [drag](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/) |
| claim.order.orthoptera.exceptions | 部分种类翅退化或短。 | 以翅缩短的螽斯为例。 | forewing, hindwing | [uwkaty03](https://hort.extension.wisc.edu/articles/katydids/) |
| claim.order.hemiptera.exceptions | 蝽类的喙常从头前下方伸出。蝉和蚜虫的喙基部更靠后，翅的质地也有差异。 | 比较蝽、蝉与蚜虫的口器着生位置及成虫翅质。 | beak, head, membrane | [hem](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) [sub06](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/) [cic06](https://cicadas.wisc.edu/cicada-basics/) |
| claim.order.mantodea.exceptions | 螳蛉也有捕捉足和长前胸。查看翅质与翅脉，静态照片无法显示头部活动幅度。 | 有翅成虫与螳蛉科比较。 | raptorial, prothorax, membrane, net | [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) [mantisfly06](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/) [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) |
| claim.order.blattodea.exceptions | 白蚁也属于本目，不能把典型蜚蠊体型套用到白蚁。观察腰部与触角可帮助区分白蚁和蚂蚁。 | 分类位置据佛罗里达大学。体形比较限蚂蚁与白蚁。 | waist, beaded, elbow | [ter06](https://ask.ifas.ufl.edu/publication/IN278) [blad06](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/) [alate06](https://extension.umd.edu/resource/ants-and-termites-how-tell-difference) |
| claim.order.phasmatodea.exceptions | 部分螽斯亦拟态枝叶，勿仅凭体型定目。 | 叶形螽斯与叶形竹节虫比较。 | leaf, saltatorial | [uwkaty03](https://hort.extension.wisc.edu/articles/katydids/) [phas06](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/) |
| claim.order.neuroptera.exceptions | 与蜻蜓目都可有网状翅脉。比较触角与翅前缘横脉，停栖姿态只作辅助。 | 只比较成虫，遮挡触角时保留不确定性。 | net, crossvein, setaceous, antenna | [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) [drag](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/) |
| claim.order.dermaptera.exceptions | 少数种类尾须未形成明显的钳。也有无翅种类。 | 仅少数类群尾须未形成明显尾铗。 | cerci, forceps, forewing | [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) |

### 形态术语

| 编号 | 当前概述 | 适用条件 | 图谱词号 | 来源 |
|---|---|---|---|---|
| claim.trait.wings.scaled | 多数蝶蛾的翅面覆盖细小的鳞片。透翅蛾的透明翅区可缺少色鳞。 | 蝶蛾成虫翅面。注意透明部分。 | scales, clear_patch | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [sesiid03](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/) |
| claim.trait.wings.elytra | 甲虫通常有硬化的前翅，静息时在背部中线相接。隐翅虫的鞘翅常很短，花萤的鞘翅较柔软。 | 甲虫成虫前翅，另查长度与质地。 | elytra, elytral_suture | [col06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) [rove06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-staphylinidae/) [soldier06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-cantharidae/) |
| claim.trait.wings.hemelytra | 许多异翅类前翅基部革质、端部膜质。蝉也属于半翅目，翅通常通体膜质。 | 比较有翅异翅类与蝉的前翅。 | hemelytra, corium, hemelytral_membrane | [hem](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) [sub06](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/) [cic06](https://cicadas.wisc.edu/cicada-basics/) |
| claim.trait.wings.membranous | 透明膜质翅广泛见于多目，不能单独定目。 | 在翅面透光且边缘清晰时使用。 | membrane | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) |
| claim.trait.wings.halteres | 典型有翅双翅目成虫的后翅特化为平衡棒。先辨认前翅与后方的小棒，再核对翅数。 | 典型有翅双翅目成虫，需看清翅基。 | haltere, one_pair | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [ked06](https://cals.cornell.edu/integrated-pest-management/outreach-education/fact-sheets/sheep-ked-m-ovinus-livestock-ipm-fact-sheet) |
| claim.trait.wings.two_pairs | 两对翅分别着生在中胸和后胸。翅重叠时，照片中露出的翅数可能偏少。 | 翅基可辨的成虫。 | two_pairs, mesothorax, metathorax | [wing](https://genent.cals.ncsu.edu/bug-bytes/thorax/wings-2/) [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) |
| claim.trait.wings.venation_net | 翅脉繁密呈网状，见于蜻蜓、蚁蛉等，非单一目特征。 | 比较蜻蜓与蚁蛉成虫的翅脉。 | net, crossvein | [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) [adult06](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults) |
| claim.trait.wings.roofed | 静息时两侧翅斜向下覆盖背部，形似屋脊。蝉和一些螽斯可见这种姿态。 | 翅在自然静息状态的成虫。 | forewing, hindwing | [cic06](https://cicadas.wisc.edu/cicada-basics/) [uwkaty03](https://hort.extension.wisc.edu/articles/katydids/) |
| claim.trait.antennae.filiform | 各节近等粗；广泛分布。 | 触角连续多节可辨。 | thread | [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) [blad06](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/) |
| claim.trait.antennae.clavate | 触角逐渐向末端加粗。许多蝶类触角末端膨大，部分蚁蛉也有棒状触角。 | 完整触角，从基部追到末端。 | club | [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [adult06](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults) |
| claim.trait.antennae.plumose | 触角轴上的长毛形成羽毛状轮廓。栉齿状触角则有成排的梳齿状分支。 | 须分辨长毛和枝状突起。 | plumose, comb | [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) |
| claim.trait.antennae.geniculate | 触角在柄节之后明显弯折。工蚁常具此特征，不能据此概括整个膜翅目。 | 完整工蚁触角，需定位柄节。 | elbow, scape | [ants](https://australian.museum/learn/species-identification/ask-an-expert/what-do-ants-look-like/) [antparts03](https://askabiologist.asu.edu/explore/ant-anatomy) [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) |
| claim.trait.antennae.serrat | 触角的一侧呈锯齿形，部分叩甲可见。 | 取触角侧面轮廓。 | sawtooth | [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) [click06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-elateridae/) |
| claim.trait.antennae.lamellate | 金龟子等的端部片状鳃叶。 | 金龟子科成虫触角末端。 | lamellate | [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) [scar06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-scarabaeidae/) |
| claim.trait.antennae.moniliform | 触角各节近似小珠，白蚁常见。与蚂蚁比较时还要检查腰部。 | 白蚁与蚂蚁，须比较相邻触角节。 | beaded | [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) [ter06](https://ask.ifas.ufl.edu/publication/IN278) [alate06](https://extension.umd.edu/resource/ants-and-termites-how-tell-difference) |
| claim.trait.antennae.aristate | 许多蝇类的触角末部膨大，侧面伸出触角芒。刚毛状触角则整体向端部变细。 | 辨别触角侧芒与整根渐细的触角。 | aristate, setaceous | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [ant](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) |
| claim.trait.legs.cursorial | 适于奔跑，如蜚蠊的足。 | 典型奔跑足，以蜚蠊为例。 | femur, tibia, tarsus | [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) [mov06](https://genent.cals.ncsu.edu/bug-bytes/thorax/locomotion/) |
| claim.trait.legs.saltatorial | 后足腿节膨大有助于跳跃。蝗虫、蟋蟀和部分甲虫都有跳跃足。 | 比较后足与其他足的粗细。 | saltatorial, femur | [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) [ort](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) [flea06](https://hort.extension.wisc.edu/articles/flea-beetles/) |
| claim.trait.legs.raptorial | 前足可抓握猎物，常见于螳螂。螳蛉也有捕捉足，需比较成虫的翅。 | 螳螂与螳蛉抓握猎物的前足。 | raptorial | [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) [mantisfly06](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/) |
| claim.trait.legs.natatorial | 部分水生甲虫的中足或后足扁平，划水时像桨。 | 水生甲虫的中足或后足整体。 | tibia, tarsus | [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) [mov06](https://genent.cals.ncsu.edu/bug-bytes/thorax/locomotion/) |
| claim.trait.legs.fossorial | 适于挖掘的足。蝼蛄用前足掘土。 | 蝼蛄的前足整体。 | femur, tibia | [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) [ort](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) |
| claim.trait.legs.corbicula | 蜜蜂工蜂用后足的花粉篮运送粉团。要看清承载结构，不能只看散落的花粉。 | 限采粉的蜜蜂工蜂。 | corbicula | [honey06](https://ask.ifas.ufl.edu/publication/IN1005) |
| claim.trait.body.head_thorax_abdomen | 典型成虫的身体分头、胸、腹三部，胸部有三对足。部分幼虫不具胸足。 | 比较典型成虫和无胸足的双翅目幼虫。 | head, thorax, abdomen, larva | [hand](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) [leg](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) |
| claim.trait.body.compound_eyes | 许多成虫头部两侧有复眼，每个复眼由许多小眼构成。 | 观察成虫头部两侧。 | compound | [head](https://genent.cals.ncsu.edu/bug-bytes/head/) [hand](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) |
| claim.trait.body.wasp_waist | 细腰亚目（Apocrita）的躯体有明显腰部缢缩。锯蜂同属膜翅目，腰部宽。 | 比较细腰亚目成虫与锯蜂。 | waist | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [saw](https://australian.museum/learn/animals/insects/sawflies/) |
| claim.trait.body.cerci | 腹部末端一对附肢，如革翅目的钳状尾须。 | 腹部末端，尾铗以典型蠼螋为例。 | cerci, forceps | [abd](https://genent.cals.ncsu.edu/bug-bytes/abdomen/) [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) |
| claim.trait.body.ovipositor | 产卵器是雌虫用于产卵的结构。在部分膜翅目中，它已特化为螫针。 | 雌性腹部末端，功能随类群变化。 | ovipositor, sting | [abd](https://genent.cals.ncsu.edu/bug-bytes/abdomen/) |
| claim.trait.body.sclerite_pattern | 透翅蛾可有类似胡蜂的色带。仅凭体色和斑纹不足以定目。 | 体壁可见的成虫。色带单独使用易混淆。 | sclerite, clear_patch | [hand](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) [sesiid03](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/) |

### 易混比较

| 编号 | 当前概述 | 适用条件 | 图谱词号 | 来源 |
|---|---|---|---|---|
| claim.comparison.bee_vs_hoverfly | 蜜蜂有两对翅，工蜂后足有花粉篮。食蚜蝇只有一对飞行翅，后翅特化为平衡棒，触角常较短。翅可能重叠，不能只数照片中露出的翅。 | 比较成年蜜蜂与食蚜蝇，花粉篮仅指工蜂。 | two_pairs, one_pair, corbicula, haltere, antenna | [honey06](https://ask.ifas.ufl.edu/publication/IN1005) [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [syrph03](https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-syrphidae/) [bee06](https://www.ndsu.edu/agriculture/extension/publications/insects-look-bees) |
| claim.comparison.wasp_vs_clearwing | 胡蜂腹基部缢缩，前后翅以小钩相连。透翅蛾前翅常窄，翅上可见透明区，尤以后翅为明显。小钩和鳞片看不清时，黑黄条纹不足以定目。 | 有翅胡蜂与透翅蛾成虫。 | waist, hamuli, clear_patch, scales | [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [sesiid03](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/) |
| claim.comparison.dragonfly_vs_antlion | 蜻蜓复眼大，触角极短。蚁蛉成虫触角较明显，末端可膨大或弯曲。两者都可见网状翅脉，单看翅脉密度不能区分。 | 蜻蜓与蚁蛉成虫，需可辨完整触角。 | compound, setaceous, club, net | [odo](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) [drag](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/) [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) [adult06](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults) |
| claim.comparison.beetle_vs_bug | 瓢虫的鞘翅在背部直线相接，口器为咀嚼式。蝽科具刺吸式喙，成虫前翅末端通常为膜质。若虫还没有发育完全的翅。 | 比较瓢虫科和蝽科，翅质限成虫。 | elytra, elytral_suture, chewing, beak, hemelytral_membrane, nymph | [col06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) [hem](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) [pent03](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/family-pentatomidae/) |
| claim.comparison.butterfly_vs_moth | 两者同属鳞翅目。这里只比较成虫。蛱蝶科触角末端常膨大，前足缩短，常收在胸下。夜蛾科常见丝状触角。若触角或足被遮挡，仅凭翅色或活动时间不足以定科。 | 仅限所列蛱蝶科和夜蛾科的典型成虫。 | club, thread, brush_legs | [lep](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) [nymph03](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-nymphalidae/) [owl06](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-noctuidae/) |
| claim.comparison.ant_vs_termite | 工蚁触角多呈膝状，腰部缢缩。白蚁触角呈念珠状，腰部较宽。只有观察到有翅型时才比较翅长，白蚁前后翅近等长，蚂蚁前翅较长。 | 工蚁腰部和触角可观察，翅长仅比较有翅型。 | elbow, waist, beaded, forewing, hindwing | [antparts03](https://askabiologist.asu.edu/explore/ant-anatomy) [ter06](https://ask.ifas.ufl.edu/publication/IN278) [alate06](https://extension.umd.edu/resource/ants-and-termites-how-tell-difference) |
| claim.comparison.cicada_vs_katydid | 蝉有刺吸式喙和短触角，翅多为膜质。螽斯有咀嚼式口器，触角通常细长，后足适于跳跃。 | 比较成虫口器、触角和后足。 | beak, setaceous, membrane, chewing, antenna_ratio, saltatorial | [cic06](https://cicadas.wisc.edu/cicada-basics/) [sub06](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/) [tett03](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/family-tettigoniidae/) [uwkaty03](https://hort.extension.wisc.edu/articles/katydids/) [ort](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) |
| claim.comparison.firefly_vs_soldierbeetle | 两者都是鞘翅目。从背面观察，萤科的前胸背板常遮住头部，花萤科的头部通常外露。视角会造成遮挡，部分萤科成虫也不闪光。 | 背面观察两科典型成虫。 | pronotum, head | [fire06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-lampyridae/) [sold06](https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/soldier-beetles) [lamp06](https://extension.okstate.edu/fact-sheets/an-introduction-to-fireflies) |
| claim.comparison.mantis_vs_mantisfly | 螳螂和螳蛉都能有捕捉足和长前胸。螳螂成虫前翅常增厚，螳蛉成虫有两对膜质网脉翅。翅未发育或被遮挡时需更多证据。 | 翅可辨的螳螂与螳蛉成虫。 | raptorial, prothorax, tegmen, membrane, net | [mant06](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) [mantisfly06](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/) [neu](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) |
| claim.comparison.earwig_vs_rovebeetle | 两者前翅都可能很短。蠼螋成虫腹末常有一对明显的尾铗。隐翅虫常有短鞘翅，外露的腹部可弯曲。若腹末被遮盖，不能排除尾铗。 | 腹末可辨的蠼螋和隐翅虫成虫。 | forceps, cerci, elytra, abdomen | [ear06](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) [rove06](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-staphylinidae/) [rov06](https://hort.extension.wisc.edu/articles/rove-beetles-staphylinidae/) |
| claim.comparison.robberfly_vs_sphecidwasp | 食虫虻有一对飞行翅，后翅特化为平衡棒，面部常具须状刚毛。泥蜂有两对翅，腹基部缢缩。背面照片可能看不清面部。 | 比较典型有翅成虫，需观察面部。 | one_pair, haltere, mystax, waist, two_pairs | [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) [asil03](https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-asilidae/) [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [sphecid06](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/family-sphecidae/) |
| claim.comparison.beefly_vs_bumblebee | 蜂虻通常触角短，前翅一对，后翅为平衡棒。熊蜂触角较长，有两对翅。两者体表都可能多毛，翅重叠时需寻找其他线索。 | 比较两类有翅成虫。触角长短为相对特征。 | one_pair, haltere, two_pairs, antenna | [bee06](https://www.ndsu.edu/agriculture/extension/publications/insects-look-bees) [beefly06](https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-bombyliidae/) [hym](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) [dip](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) |

## 书目定位

| 来源 | 文献 | 核对范围 |
|---|---|---|
| abd | [NC State · ENT 425 · Abdomen](https://genent.cals.ncsu.edu/bug-bytes/abdomen/) | Cerci, ovipositor and sting |
| adult06 | [Missouri Department of Conservation · Antlion Adults](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults) | Description and similar species |
| alate06 | [University of Maryland Extension · Ants and Termites · How to Tell the Difference](https://extension.umd.edu/resource/ants-and-termites-how-tell-difference) | Comparison of ants and termites |
| ant | [NC State · ENT 425 · Antennae](https://genent.cals.ncsu.edu/bug-bytes/head/antennae/) | Types of Antennae |
| antparts03 | [Arizona State University · Ant Anatomy](https://askabiologist.asu.edu/explore/ant-anatomy) | Worker body and antennae |
| ants | [Australian Museum · Ants, identification](https://australian.museum/learn/species-identification/ask-an-expert/what-do-ants-look-like/) | Body, antennae and castes |
| asil03 | [NC State University · ENT 425 · Family Asilidae](https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-asilidae/) | Description and Spot ID Key Characters |
| bee06 | [NDSU Extension · Insects That Look Like Bees](https://www.ndsu.edu/agriculture/extension/publications/insects-look-bees) | Flies, hover flies and bee flies |
| beefly06 | [NC State · ENT 425 · Family Bombyliidae](https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-bombyliidae/) | Description and Spot ID Key Characters |
| blad06 | [NC State · ENT 425 · Order Blattodea](https://genent.cals.ncsu.edu/insect-identification/order-blattodea/) | Cockroach body and antennae only |
| cic06 | [UW–Madison · Cicada Basics](https://cicadas.wisc.edu/cicada-basics/) | Adult body and wing characters |
| click06 | [NC State · ENT 425 · Family Elateridae](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-elateridae/) | Description and Spot ID Key Characters |
| col06 | [NC State · ENT 425 · Order Coleoptera](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/) | Spot ID Key Characters, development and adult or immature morphology |
| dip | [NC State · ENT 425 · Order Diptera](https://genent.cals.ncsu.edu/insect-identification/order-diptera/) | Spot ID Key Characters, development and adult or immature morphology |
| drag | [Australian Museum · Dragonflies and damselflies, identification](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/) | Adult head, mouthparts, wings and posture |
| ear | [Australian Museum · Earwigs](https://australian.museum/learn/animals/insects/earwigs/) | Adult cerci and wing characters |
| ear06 | [NC State · ENT 425 · Order Dermaptera](https://genent.cals.ncsu.edu/insect-identification/order-dermaptera/) | Spot ID Key Characters, development and adult or immature morphology |
| fire06 | [NC State · ENT 425 · Family Lampyridae](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-lampyridae/) | Description and Spot ID Key Characters |
| flea06 | [UW–Madison Extension · Flea Beetle](https://hort.extension.wisc.edu/articles/flea-beetles/) | Adult hind legs and jumping |
| hand | [NC State Extension · Extension Gardener Handbook, ch. 4, Insects](https://content.ces.ncsu.edu/extension-gardener-handbook/4-insects) | Chapter 4, insect anatomy and metamorphosis |
| head | [NC State · ENT 425 · Head](https://genent.cals.ncsu.edu/bug-bytes/head/) | External features of the head |
| hem | [NC State · ENT 425 · Hemiptera · Heteroptera](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/) | Spot ID Key Characters, development and adult or immature morphology |
| honey06 | [UF/IFAS · EENY568 · European Honey Bee](https://ask.ifas.ufl.edu/publication/IN1005) | Worker morphology and pollen collection |
| hym | [NC State · ENT 425 · Order Hymenoptera](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/) | Spot ID Key Characters, development and adult or immature morphology |
| ked06 | [Cornell CALS · Sheep Ked (M. ovinus)](https://cals.cornell.edu/integrated-pest-management/outreach-education/fact-sheets/sheep-ked-m-ovinus-livestock-ipm-fact-sheet) | Identification of sheep ked |
| lamp06 | [Oklahoma State University Extension · An Introduction to Fireflies](https://extension.okstate.edu/fact-sheets/an-introduction-to-fireflies) | Fireflies, Lightning Bugs or Glowworms |
| leg | [NC State · ENT 425 · Legs](https://genent.cals.ncsu.edu/bug-bytes/thorax/legs/) | Leg Adaptations and Modifications, Abdominal Prolegs |
| lep | [NC State · ENT 425 · Order Lepidoptera](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/) | Spot ID Key Characters, development and adult or immature morphology |
| lions06 | [CSIRO · Neuroptera · Lacewings and Antlions](https://ento.csiro.au/education/insects/neuroptera.html) | Adult wings and antennae |
| mant06 | [NC State · ENT 425 · Order Mantodea](https://genent.cals.ncsu.edu/insect-identification/order-mantodea/) | Spot ID Key Characters, development and adult or immature morphology |
| mantis | [Australian Museum · Praying mantises](https://australian.museum/learn/animals/insects/praying-mantises-order-mantodea/) | Head, limbs and wing characters |
| mantisfly06 | [NC State · ENT 425 · Family Mantispidae](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/) | Description and Spot ID Key Characters |
| mouth | [NC State · ENT 425 · Mouthparts](https://genent.cals.ncsu.edu/bug-bytes/mouthparts/) | Modified mandibulate and fluid-feeding mouthparts |
| mov06 | [NC State · ENT 425 · Locomotion](https://genent.cals.ncsu.edu/bug-bytes/thorax/locomotion/) | Walking and Running, Swimming and Skating |
| neu | [NC State · ENT 425 · Order Neuroptera](https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/) | Spot ID Key Characters, development and adult or immature morphology |
| nymph03 | [NC State University · ENT 425 · Family Nymphalidae](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-nymphalidae/) | Description and Spot ID Key Characters |
| odo | [NC State · ENT 425 · Order Odonata](https://genent.cals.ncsu.edu/insect-identification/order-odonata/) | Spot ID Key Characters, development and adult or immature morphology |
| ort | [NC State · ENT 425 · Order Orthoptera](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/) | Spot ID Key Characters, development and adult or immature morphology |
| owl06 | [NC State · ENT 425 · Family Noctuidae](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-noctuidae/) | Description and Spot ID Key Characters |
| pent03 | [NC State University · ENT 425 · Family Pentatomidae](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-heteroptera/family-pentatomidae/) | Description and Spot ID Key Characters |
| phas06 | [NC State · ENT 425 · Order Phasmatodea](https://genent.cals.ncsu.edu/insect-identification/order-phasmatodea/) | Spot ID Key Characters, development and adult or immature morphology |
| rov06 | [UW–Madison Extension · Rove Beetles (Staphylinidae)](https://hort.extension.wisc.edu/articles/rove-beetles-staphylinidae/) | Adult elytra and abdominal movement |
| rove06 | [NC State · ENT 425 · Family Staphylinidae](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-staphylinidae/) | Description and Spot ID Key Characters |
| saw | [Australian Museum · Sawflies](https://australian.museum/learn/animals/insects/sawflies/) | Adult waist and identification |
| scar06 | [NC State · ENT 425 · Family Scarabaeidae](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-scarabaeidae/) | Description and Spot ID Key Characters |
| sesiid03 | [NC State University · ENT 425 · Family Sesiidae](https://genent.cals.ncsu.edu/insect-identification/order-lepidoptera/family-sesiidae/) | Description and Spot ID Key Characters |
| sold06 | [University of Minnesota Extension · Soldier beetles](https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/soldier-beetles) | Adult identification and exposed head |
| soldier06 | [NC State · ENT 425 · Family Cantharidae](https://genent.cals.ncsu.edu/insect-identification/order-coleoptera/family-cantharidae/) | Description and Spot ID Key Characters |
| sphecid06 | [NC State · ENT 425 · Family Sphecidae](https://genent.cals.ncsu.edu/insect-identification/order-hymenoptera/family-sphecidae/) | Description and Spot ID Key Characters |
| stick06 | [Australian Museum · What do stick insects look like?](https://australian.museum/learn/species-identification/ask-an-expert/what-do-stick-insects-look-like/) | Body form, limbs and feeding |
| sub06 | [NC State · ENT 425 · Order Hemiptera Suborder Homoptera](https://genent.cals.ncsu.edu/insect-identification/order-hemiptera-suborder-homoptera/) | Beak position and wings in cicadas and aphids only |
| syrph03 | [NC State University · ENT 425 · Family Syrphidae](https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-syrphidae/) | Description and Spot ID Key Characters |
| ter06 | [UF/IFAS · EENY121 · Formosan Subterranean Termite](https://ask.ifas.ufl.edu/publication/IN278) | Classification and antennal characters |
| tett03 | [NC State University · ENT 425 · Family Tettigoniidae](https://genent.cals.ncsu.edu/insect-identification/order-orthoptera/family-tettigoniidae/) | Description and Spot ID Key Characters |
| uwkaty03 | [University of Wisconsin–Madison Extension · Katydids](https://hort.extension.wisc.edu/articles/katydids/) | Body shape, wings and sound production |
| wing | [NC State · ENT 425 · Wings](https://genent.cals.ncsu.edu/bug-bytes/thorax/wings-2/) | Wing attachment and specializations |

## 离线验证

`pipeline.claims.bind_claims` 读取 `data/morphology/claims.json`。每条记录按种类指回特征、限制、术语或整组比较，逐一核对两种语言的原始值。比较依据和术语等级也参与计算。来源表与图谱共用编号时标题和网址必须一致。每条记录另对整组公开信息计算摘要，避免从一个有效词号误改为另一个有效词号。

摘要用来发现内容漂移。摘要不能证明作者身份或学术正确性。新增修订需要对照真实资料和反例，保留前一版摘要，更新原因、适用条件、来源定位和双语正文。无法支撑的断言应从发行材料撤下，留在非公开待核区域，不能只改状态或重算摘要。发布时复核代码与数据差异。

在仓库根目录运行 `python -m unittest discover -s tests -p test_claims.py`。22 项测试涵盖双语漂移、条目缺失、重复与伪造状态、来源和词号错配、检索主结构变更及旧摘要复用。离线复算不依赖实时网页可达性。来源内容会变化，后续查证时按 URL、定位和日期重新检查。
