# Naturalis 科学资料独立交叉复核

隔离上下文 AI 复核者 `scientific_cross_review`，首轮检查于 2026-12-27 UTC。复核者直接查看影像、原观察与文献，再向集成人提交建议。复核时可见物种标签和既有数据，存在标签引导偏差。本次没有人类昆虫学家参与，不构成独立物种重鉴、专家认证或发行批准。下面的建议记录裁决前的意见。

## 基线图像与来源

固定提交 `38e54bb7db08953636a7df871d49e4abb34bb236`。[逐图记录](independent-science.json) 含输入摘要、抽样参数、图版位置及发现。[朝向表](independent-science.views.json) 用照片编号和整图 WebP 的 SHA-256 绑定每条判断。按 `observation` 可查 iNaturalist 原观察，`photo` 指其中一张。本文不记录观察坐标。

| 范围 | 检查内容 | 结果与边界 |
| --- | --- | --- |
| visual-4 中 870 张 collection | 逐图筛查主要类群、主体、显著虫态冲突，第二遍判读朝向 | 涉及 835 个物种、224 科、22 目。不能据缩略图确认隐存种、性别或微观结构。 |
| 另 45 张历史照片 | 复查 8 条来源变动、8 张身份未确认、12 组 24 张对比图、6 张图的 7 条结构定位等，集合有交叉 | 与前一行合计 915 张、914 个观察编号。 |
| 915 张本地机器核对 | 实测缩略图及整图 WebP 哈希，对照采集快照、观察编号、原始摘要字段、许可代码、虫态和性别映射 | 基线 870 张的来源快照均为物种级 research，记录无反对票，738 张 CC BY，132 张 CC0。分类骨干仅核对名称和谱系，未据此重判照片。 |
| 随机分层 44 张及高风险图 | 每目按 `SHA256(UTF8("Naturalis-38e54bb-independent/" + 十进制照片编号))` 升序取前两张。合并 118 张带风险或专题标记的照片后为 158 张 | 全部放大查看。含基线 73 张非普通成虫阶段标签和全部 45 张历史图，两组与随机样本有交叉。 |
| 来源在线复查 | 通过 iNaturalist 观察 API 重读 78 个观察的 79 张图，含随机样本 44 张、8 条来源变动及争议记录 | 余图基于仓库采集快照。来源页面后续仍可能变化。观察号不同不能证明生物个体互异。 |

先按目、科、来源种名、照片编号排列 870 张，追加原媒体表顺序的 45 张历史图。浏览器等比呈现 19 张 7 × 7 图版，不裁切。按每张图达到的最高查看分辨率，716 张仅查看缩略图（最大 198 × 128），171 张另看整图缩放版（最大 368 × 237），28 张直接查看整图文件。逐图记录中无 `detail` 代表仅看图版，`enlarged` 和 `native` 分别代表后两类。`live` 表示另查原观察，`random` 标示随机样本，`flags` 包含抽查理由，`limit` 为建议的使用限制。未写评语意味着在该分辨率和范围内未另提意见。

基线朝向计背面 393、斜面 225、侧面 169、正面 13、腹面 1。另有 62 张无法稳妥区分，5 张为卵或卵群，2 张为迹证。斜面表示能辨认视角但同时露出不同体面。卵、迹证和不确定均不能为物种增加一个确定的身体朝向。原始虫态计成虫 649、若虫 51、幼虫 9、卵 5、亚成虫 4、初羽化 4、无值 148。性别计雌 215、雄 204、无值 451。这些数字反映来源字段，先于下列图像适用范围修订。

## 原观察与单张照片之间的差别

| 照片编号 | 交叉证据 | 建议 |
| --- | --- | --- |
| 561882980 | [原观察](https://www.inaturalist.org/observations/311267786) 记虫瘿。与 [比利时鳞翅目资料](https://projects.biodiversity.be/lepidoptera/species/5581/) 中 *Augasma aeratella* 的生活史相容，画面没有幼虫本体 | 仅作迹证，不以幼虫图计入发育比较 |
| 511716304 | [原观察](https://www.inaturalist.org/observations/284719732) 注释 22/28，背部纵裂。按 [iNaturalist 注释表](https://help.inaturalist.org/en/support/solutions/articles/151000170738-how-to-use-inaturalist-search-urls) 为蜕皮 | 仅作迹证 |
| 23336841、83857698 | [护卵](https://www.inaturalist.org/observations/15612004) 和 [产卵](https://www.inaturalist.org/observations/52740645) 都有成虫及卵 | 性别指成虫，不给卵赋性别，不拼成同个体生长序列 |
| 258244756 | [原观察](https://www.inaturalist.org/observations/149831011) 指左侧小个体。黄黑角斑与 [十四星瓢虫资料](https://www.nhsn.org.uk/species/14-spot-ladybird/) 符合 | 标明位置，前方橙色大个体不适用这一种名 |
| 321654290 | [原观察](https://www.inaturalist.org/observations/184284640) 指浅色猎物。红黑色蜂另有[观察编号](https://www.inaturalist.org/observations/184284638) | 主体遮挡严重，不能用于种级鉴别 |
| 394447828、531844101 | 前者[观察者注明异常型](https://www.inaturalist.org/observations/222663847)，与 [Brenthis ino 常见翅斑](https://www.sommerfugl-id.dk/en/art/brenthis-ino) 不同。后者涉及 [Chrysoperla carnea 复合种](https://databases.nbair.res.in/Featured_insects/Chrysopids.php) | 保留来源说法，避免作典型斑纹或种级识别样本 |
| 355728306、614051351 | [性别值 20](https://www.inaturalist.org/observations/201510505) 为无法判定。红带蓟马的 nymph 用法可见 [佛罗里达大学资料](https://ask.ifas.ufl.edu/publication/IN256) | 前者保留无性别值，后者仅沿用来源术语，不判具体龄期 |

原观察的虫态、性别、存在证据可以分别指向组照中的不同对象。纠错时应保留快照原值和图库解释之间的差异。8 条历史变动均已查原观察与图像，未发现足以推翻来源新增注释的明确证据。性别仍依来源，分类待核项维持原限制。

### 争议身份

- [760325872](https://www.inaturalist.org/observations/413139379) 的 *Onchestus rentzi* 与 *Anchiale robusta*、[776287871](https://www.inaturalist.org/observations/421065811) 的 *Timomenus komarowi* 与 *T. aeris* 仍有不同鉴定意见。图像不能消解分歧，维持目级。
- 螳螂目 777111313、777077655、777074067、776179042、777074116 涉及同属近似分类处理、卵鞘或诊断结构不可见。参照 [Hierodula 异名研究](https://zoologicalbulletin.de/BzB_Volumes/BzB_72_1/133_laszlo_20230610.pdf) 与 [相关分类讨论](https://www.frontiersin.org/journals/insect-science/articles/10.3389/finsc.2026.1757219/full)，不能直接从旧名或单张照片推出接受名。保留目级。777074067 和 777074116 同属[一个观察](https://www.inaturalist.org/observations/421440460)。
- [777270900](https://www.inaturalist.org/observations/421534412) 可见尾铗。考虑 [Forficula 的隐存种问题](https://museucienciesjournals.cat/abc/issue/48-1-2025-abc/revising-the-geographic-distribution-of-western-european-iforficulai-dermaptera-using-mtdna-data.pdf#page=2)，维持种级未确认。

## 鉴别、术语和生态关系

逐图复查 `pair-evidence.json` 12 对图的目标结构。照片编号及可见性见逐图记录的 `pair` 项。777547259 尾端处于阴影，不能精数腹节。777946246 后足小团块可见，不能据此证明传粉。777855362 下方个体的腰部需放大，670064009 不能证明有翅型的翅长比例。7 条既有结构定位经图像复查，其中 777700796 同时用于触角和尾铗。位置有教学价值，不能泛化成种级排除标准。

对 95 条形态声明中的 5 条作重点复核，未据此宣称全术语复核。

- `claim.trait.body.cerci` 与 `claim.trait.body.ovipositor` 的说明符合 [NC State 腹部附肢](https://genent.cals.ncsu.edu/bug-bytes/abdomen/)。尾铗以典型蠼螋为例，产卵器特化为螫针限部分膜翅目雌虫。
- `claim.order.neuroptera.antennae` 中的棒状实例和 `claim.comparison.dragonfly_vs_antlion` 参考 [蚁蛉成虫](https://mdc.mo.gov/discover-nature/field-guide/antlion-adults) 与 [蜻蜓目](https://genent.cals.ncsu.edu/insect-identification/order-odonata/)。触角端部与复眼须清晰可见，网状翅脉不能单独分开两者。
- `claim.comparison.ant_vs_termite` 与 [工蚁形态](https://askabiologist.asu.edu/explore/ant-anatomy) 和 [蚂蚁、白蚁有翅型比较](https://extension.umd.edu/resource/ants-and-termites-how-tell-difference) 相符。工蚁的膝状触角不能直接套到所有雄蚁。

生态资料抽查德国小蠊偏好温暖的厨房缝隙，与 [UC IPM](https://ipm.ucanr.edu/home-and-landscape/cockroaches/) 相符。基线 `accounts.json` 的 8 条种间关系已分别核对方向和适用范围。

- [宾州州立大学馆藏说明](https://ento.psu.edu/about/facilities/frost/exhibits/insects-of-pennsylvania) 交叉列出 *Xenox tigrinus* 与 *Xylocopa virginica*。[路易斯安那州资料](https://www.lsuagcenter.com/articles/page1619563878903) 的花粉与木蜂幼体取食顺序仅查到检索索引文本，未核全文。不能证明寄主唯一。
- [瓢虫实验](https://www.jstage.jst.go.jp/article/aez/44/2/44_2_215/_article/-char/en) 的 18 次种间捕食方向为 *Harmonia axyridis* 幼虫取食 *Coccinella septempunctata brucki* 幼虫。限实验和该亚种。[螳螂实验摘要](https://pubmed.ncbi.nlm.nih.gov/24284560/) 支持雌性 *Miomantis caffra* 对雄性 *Orthodera novaezealandiae* 的吸引和捕食，不能估算野外频率。
- 新西兰 Plant-SyNZ 的猎物表中，[Micromus tasmaniae](https://interestinginsects.landcareresearch.co.nz/taxa/828fc76c-2ba3-4222-806c-c24b9d566e45)、[Drepanacra binocula](https://interestinginsects.landcareresearch.co.nz/taxa/ef8e377d-0250-4025-94f5-0093572a4a2b)、[Coccinella undecimpunctata](https://interestinginsects.landcareresearch.co.nz/taxa/57a19cb5-dd5f-43c6-81d9-ce1af8f0f6c0) 均列苹果绵蚜为猎物。最后一表还列 *M. tasmaniae*，此项证据为 7/10。[Oechalia schellenbergii](https://interestinginsects.landcareresearch.co.nz/taxa/3fa69835-c468-4350-a5c1-0cae9f449038) 列 *Pseudocoremia suavis*。其余四条均为 10/10。分值表示证据质量，不代表频率或虫态。

## 新增 OdonTraits Europe 数据

检查 `data/morphology/odontraits.json`，SHA-256 为 `15ab9c5cecdfccccdd3c48b71033c94532e1458792ada24ea28a978b45f54bff`。读取 [OdonTraits Europe 数据说明及原始表](https://zenodo.org/records/17248816)，核对 DOI、七位作者、CC BY 4.0 和全部六份 CSV 的原始 MD5。每表有 143 个唯一种名。基线蜻蜓目中重合 25 名，去掉分类映射待核的 *Libellula depressa* 后，24 行均吻合。字段检查包括源名、属、科、本地目标标识、数字区间、类别、双语生境与产卵说明关键词和月份。原始表摘要及缺项见逐图记录中的 `odontraits`。

| 字段 | 核对结果与适用范围 |
| --- | --- |
| `habitat` | 富营养水体 14，溪河 4，广适型 3，地中海溪河、贫营养水体、临时水体各 1。保留欧洲资料语境，不代表每张照片拍摄地或全部生境。 |
| `flight` | 24 种均取主要飞行期起止月，不取极端记录。*Somatochlora sahlbergi* 的 7–7 表示 7 月，不据此断言全年其他月份全球都没有成虫。 |
| `adult_mm` | 24 种与 imago 的 body_size 最小、最大值一致，单位为毫米。表示来源概括，不能当成图中个体的测量值。 |
| `exuvia_mm` | 22 种与 larvae_exuvia 的 exuvia_length 一致，表示末龄蜕壳长度，豆娘计入尾鳃。*Ischnura senegalensis* 和 *Pantala flavescens* 缺值，保留未知。 |
| `oviposition` | 10 种产入基质、13 种飞行时放卵，*Cordulegaster boltonii* 单列溪底沉积物。不可用观察照片的水体背景推断该个体正在产卵。 |

## 两批新增候选影像

[候选逐图记录](independent-science.candidates.json) 固定于 2026-12-27 UTC，SHA-256 为 `3f80a109660dc6c7c713ff188b021bde0c7bc429ca3626d9b39f37d2683011fb`。范围为两批采集结束时送审的 1,990 张候选，含后续可能撤下的照片。这里的建议保留独立初判，不能由总数反推发行数量或用作准确率。记录不含观察坐标、真实姓名或原图副本。每张记录以 `photo`、`observation`、`full` 分别给出 iNaturalist 照片号、观察号和本地整图 WebP 摘要。复核时可凭观察号进入组照，再按照片号定位。

- 逐行核对 1,990 份采集快照、照片归属、原始文件摘要字段、物种名、分类编号、许可、虫态和性别。重算 1,990 张整图和 1,990 张缩略图的 SHA-256，均吻合。照片号、观察号、原始下载摘要和整图摘要各有 1,990 个不同值。原始下载摘要仅比较记录，未重新下载原始文件。
- 23 目、826 个物种，均为物种级 research，快照记录为零异议，分类骨干表的范围均为 `name_and_lineage_match_only`。照片许可为 1,624 张 CC BY 和 366 张 CC0。快照从 17:28:59 到 17:58:49 UTC。研究级和名称匹配不排除个体误鉴或组照错配。
- 用整图等比呈现，逐图查看 41 张 7 × 7 图版（单格照片至多 218 × 139 像素）和 18 张 5 × 5 图版（至多 306 × 219）。不同批次末版有空位。按每张达到的最高分辨率，1,611 张仅查看较小图版，272 张另看放大图版（`detail=enlarged`），107 张直接打开整图文件（`detail=native`）。这能发现明显的主体、阶段和画面问题，不能保证发现所有微小附带目标、局部文字和近似种混淆。
- 255 张带初羽化、蛹、若虫、幼虫、卵或亚成虫标注的图全部放大。另以目为层，层内按 `SHA256(UTF8("Naturalis-expansion-independent/" + 十进制照片编号))` 升序取前三张，缺额取全。22 目各三张，缺翅目一张，共 67 张，标 `random=true`。其中 9 张已在虫态组内，合并后共 313 张。随机样本中 61 张放大、6 张直接打开整图。
- 通过 iNaturalist 在线观察接口另查 185 张，标 `live=true`，含全部 67 张随机样本和全部 42 张建议暂缓的照片。两者重叠一张。核对来源名称、等级、照片归属或许可、可用虫态等，疑难项另看文字或当前鉴定。核对深度依问题而异。在线回查不能代替对凭证标本的检验。
- 按[来源注释语义](https://help.inaturalist.org/en/support/solutions/articles/151000170738-how-to-use-inaturalist-search-urls)记录观察级字段。`stage` 的 2、3、4、5、6、7、16 分别为成虫 1,154、初羽化 9、蛹 6、若虫 154、幼虫 67、卵 13、亚成虫 6，其余 581 张未取得对应值。`sex` 的 10 为雌性 383 张，11 为雄性 315 张，其余 1,292 张无可用雌雄值。未标阶段不能等同于成虫，缺失值不能推断性别。

每张记录至多保留一项首要建议。42 张 `hold` 均直接查看整图，建议暂缓收录或限定可展示的证据。另有局部构图 `detail` 75、群体 `group` 64、需区分主体或阶段 `subjects` 36、阶段限制 `stage` 24、鉴别用途受限 `not-diagnostic` 16、卵鞘 `ootheca` 9、可能关联的观察 `related` 8、性别疑点 `sex` 2、纸签隐私 `privacy` 1。其余 1,713 张在上述分辨率下没有另列意见。观察编号不同也可能来自同一时段或同一地点。如 [758271379](https://www.inaturalist.org/observations/412124983) 和 [758271537](https://www.inaturalist.org/observations/412125071) 对应相同蜂旅馆说明，相隔约三分半，无法证明是独立个体。

### 需要按单张处理的证据

| 证据 | 观察与独立建议 |
| --- | --- |
| 观察虫态与照片冲突 | [69297206](https://www.inaturalist.org/observations/42845510) 所属四张组照标蛹，此张为展翅成虫。[8466059](https://www.inaturalist.org/observations/6679041) 标若虫，可见有翅的蝉与蜕壳。[320912193](https://www.inaturalist.org/observations/183900278) 同时标卵和雄性，文字却写雌蝶产卵，图中卵不可沿用该雌雄值。 |
| 迹证及不可见主体 | [771482426](https://www.inaturalist.org/observations/418708218) 仅见蝉蜕。[506314610](https://www.inaturalist.org/observations/281839100) 对应石蝇的原始证据为蜕皮，代码 22/28。[82021961](https://www.inaturalist.org/observations/51617481) 见陷阱坑，[258462489](https://www.inaturalist.org/observations/149945691) 仅见茧。[753796424](https://www.inaturalist.org/observations/409924367) 的红色纺锤形膨大符合[比利时鳞翅目目录](https://projects.biodiversity.be/lepidoptera/species/5581/)的虫瘿描述，图中看不到内部幼虫。 |
| 易混阶段 | [458063221](https://www.inaturalist.org/observations/255591916) 标若虫。[佛罗里达大学资料](https://ask.ifas.ufl.edu/publication/IN287)列 *Jadera haematoloma* 有短翅型，短翅不足以断定若虫。[513346809](https://www.inaturalist.org/observations/285592796) 唯一照片标食蚜蝇幼虫，深褐、收缩、水滴状，需与[该种蛹的描述](https://www.koppert.com/syrphidend/)区别。两张均不自行改判虫态。 |
| 纸签及同框目标 | [488444149](https://www.inaturalist.org/observations/271538984) 的纸签写 *Chelisoches morio*，当前三条鉴定为 *Schizochelisoches brevipennis*。[分类学文献](https://pmc.ncbi.nlm.nih.gov/articles/PMC5704199/)分列两种，不能按同名处理。[466319267](https://www.inaturalist.org/observations/259737723) 右方个体深底黄绿色琴形斑符合[维多利亚博物馆描述](https://collections.museumsvictoria.com.au/species/8539/)，不能把右方标签套给左方个体。367608875 的纸签印有可读地理坐标，移除文件元数据仍会泄露。 |
| 图像无法支撑鉴别 | [106761082](https://www.inaturalist.org/observations/66252642) 为湿地远景，未能找到可辨豆娘。[577141743](https://www.inaturalist.org/observations/319287301) 在分层抽样中命中，四张组照里此张严重失焦，不支持按轮廓判断种级属性。 |

## 新增形态热点

[热点复核数据](independent-science.hotspots.json) 以 `atlas_sha256` 与 `recheck_atlas_sha256` 分别固定初查和修订版 `data/morphology/atlas.json`。记录的 `x`、`y`、`r` 为初查值。坐标从图像左上角按宽高分别归一化。逐项读取整图并核对哈希、所属目与术语，先叠加中心标记查看全图（至多 318 × 238 像素），再看 308 × 230 像素的原始分辨率邻域，对其中 17 项另打开整张文件。标记用于核查焦点所在区域，未把产品缩放参数 `r` 当作解剖边界。成对结构在一对之间居中可表达整体，但标本针、叶片等也可能恰好位于中心。

- 初版新增 195 项来自 181 张照片，涉及 21 个术语。164 项的目标区域可见，11 项建议移动，18 项建议调整焦点，2 项建议更换结构或撤下。具体建议在 `suggestion` 中，保留原始证据。
- 修订后重新比对新增的 194 项。164 项保持原值，30 项按新坐标再看原始分辨率邻域并核实实际术语，标 `recheck=verified`。其中 154283219 把原定复眼改为胸部，305184136、598744575、627329418、240682570 将头部移到可见感觉器官的头端，448721410 将尾钳焦点从标本针移到钳体。
- 40677642 将同框另一昆虫的黄黑色网脉翅指作双翅目 *Triorla interrupta* 的前翅，修订版已撤下，标 `recheck=withdrawn`。本轮只复查上述增量，未将结论外推至旧热点、未显示的内部结构或整份术语本体。

## 欧洲传粉昆虫性状

[逐种复核记录](independent-science.pollinators.json) 绑定 `data/morphology/pollinators.json`，SHA-256 为 `2a6360bc3b3d43917c3e255b9a7b71ff065683705bc87ad50a82e408ef4271eb`。独立重读 [Maes 等欧洲蝴蝶数据集 0.3.0](https://zenodo.org/records/23084371)（CC0）及 [Miličić、Vujić 和 Sentil 的欧洲传粉昆虫数据库](https://zenodo.org/records/8300431)（CC BY 4.0）。对两份 Zenodo API 在线记录与本地 `source.json` 比较 DOI、标题、发布日期、修改时间、版本、作者、许可和文件清单，验证所用五个文件的字节数与 MD5。逐种记录内给出各文件 SHA-256 及原始行号，从表头行 1 起算。

先从原表按完整双名与本地物种求交，再核对本地分类编号、目和分类骨干状态。全部 19 种、61 个保留值一致。另检查 `pipeline/pollinators.py` 的 `facts` 生成结果，共 44 条区域汇编陈述。微生境合并为每种一条。另有五个可追溯的原始分类未转成展示陈述。地域、个体、年份和摄食对象的限制不能由照片或原表之外的推断补足。

| 原表 | 复核结果 |
| --- | --- |
| `tblTrait.csv` | 5,841 行、693 个不同名称。精确重合 7 种，每种的生境、寄主类型、越冬虫态、海拔分组在本表各有唯一且非空值，共 28 项。全表有同种同字段多行，不能将这 7 种的唯一性外推。展示 7 个生境、7 个相对海拔代码、5 个寄主类型、4 个越冬虫态。 |
| `syrphid_traits_20240326.txt` | 913 行、913 个名称。匹配 12 种，排除分类待核的 *Volucella pellucens*。其余 11 种逐项检查 11 列非互斥的幼期微生境，共 23 个肯定值，每种数量与原表计数一致。源列 `submerged_sedimet` 按附带 HTML 释作水下沉积物。另保留腐食性 6 种、动物食性 3 种，均限幼虫，不由此推定特定猎物。 |
| `bee_trait_20240922.csv` | 分号分隔，2,139 个不同名称。匹配 3 种，*Apis mellifera* 分类状态待核，*Xylocopa virginica* 的振动采粉值为 NA。仅 *Bombus terrestris* 的核验字段和性状字段均为 yes。[胸肌振动研究](https://pubmed.ncbi.nlm.nih.gov/39153483/)支持该能力。不能说每次访花均使用该方式、每次必然传粉成功。 |

**蝴蝶的适用边界**

- *Brenthis ino* 的 Woody 与 Egg 是原表编码。[区域生态记载](https://pyrgus.de/Brenthis_ino_en.html)提到草本寄主及藏在卵壳内的已发育幼虫。*Lampides boeticus* 的编码为 Woody 和 Pupa，[生态资料](https://www.pyrgus.de/Lampides_en.html)还记录豌豆、菜豆等寄主及迁飞。两个物种的寄主和越冬陈述均已略去。
- *Vanessa cardui* 的 Urban 仅是原表类别。原表 Adult 未转成普遍越冬结论。[英国地方调查](https://butterfly-conservation.org/sites/default/files/2025-04/Butterfly%20Report%202025%20reduced%20size.pdf#page=34)讨论了当地迁入及越冬限制。不能由此反推所有种群的越冬能力。
- 6 种的 Elevation 为 Intermediate，*Colias palaeno* 为 VeryLow。输入表未附阈值，无法换算海拔米数。后者有[低海拔湿地和高山记录](https://www.pyrgus.de/Colias_palaeno_en.html)，不能把代码当作分布上限。

**食蚜蝇的适用边界**

- *Volucella inanis* 仅报告社会性昆虫巢这一幼期微生境。资料表食性列为 saprophagous，但[英国巢内观察及取食研究](https://link.springer.com/article/10.1007/s10340-023-01643-3)支持其幼虫在黄胡蜂属巢中取食宿主幼虫。单列腐食性有实质误导风险。
- *Myathropa florea* 的 saproxylic 不足以推出以木材为食，已不输出该食性。[欧洲食蚜蝇种志](https://pollinators.ie/wordpress/wp-content/uploads/2018/05/StN-2017-Species-Accounts.pdf#page=159)列积水树洞、潮湿牛粪等发育环境。该书还记录 [*Rhingia campestris* 与湿牛粪](https://pollinators.ie/wordpress/wp-content/uploads/2018/05/StN-2017-Species-Accounts.pdf#page=220)、[*Eristalis similis* 与富含有机物的溪流](https://pollinators.ie/wordpress/wp-content/uploads/2018/05/StN-2017-Species-Accounts.pdf#page=88)。这些旁证不能逐一证实数据库所有微生境，仍应标明来源是欧洲分类汇编。

## 收录裁决后的复查

[补充逐图记录](independent-science.recheck.json) 分别记录初裁、复查时的 `visual-5.json` 摘要和 [29 张历史影像清单](visual-legacy.json) 的摘要。初查建议原样保留，后续意见单列。按初裁时的 1,990 张配对核对照片编号、观察编号和整图摘要。1,360 张进入馆藏，630 张暂缓。初查的 42 张 `hold` 全部暂缓。其余初查提出保留意见的 235 张中，190 张暂缓、45 张入藏。初查未提出意见的 1,713 张中仍有 398 张被集成人暂缓。未提出意见不代表通过独立重鉴。

`follow_up` 中的 91 张包括另外 29 张历史图、上述 45 张有保留意见的入藏图，以及从 398 张中取出初裁理由为同框、迹证或虫态的全部 17 张。放大查看整图缩放版（最大 306 × 219），复算 182 个整图和缩略图文件摘要，其中 28 张另按整图分辨率查看。核对 91 个原观察的照片归属、许可、研究级状态、来源种名和受控标记。另查蜉蝣有翅阶段 43 张，两项交集 7 张，合计 127 张、127 个观察。逐图字段 `live` 存在线观察的属性号、取值号对。空数组表示该观察未返回注释。以上两组与前文样本有交叉，不能相加为新增馆藏数。

### 裁决差异及使用限制

- 暂缓组 17 张全部保持暂缓，其中 11 张修正了理由。62660407 有可读联系方式水印，改为纸签或水印隐私。357687372 手指遮挡，改为局部。其余九张改为图像细节限制。例如 [306066086](https://www.inaturalist.org/observations/176071263) 是死亡个体，[370058725](https://www.inaturalist.org/observations/209122200) 标活体，[453528851](https://www.inaturalist.org/observations/253304989) 可见幼虫本体。单列迹证会误导。[408091234](https://www.inaturalist.org/observations/229871836) 的第二个轮廓与水面倒影相符。[228611933](https://www.inaturalist.org/observations/134146477) 的半鞘翅末端膜区已发育，与来源成虫标签相符。
- 45 张有保留意见的入藏图中 24 张主体或细节有限，17 张须区分虫态来源，3 张难以支持排他性鉴别，1 张可能与另一观察关联。[298470194](https://www.inaturalist.org/observations/171970825) 同时有个体与卵两项证据，雌性标签仅指成虫。关联图 298470383 已暂缓。*Enoicyla pusilla* 的 [631417186](https://www.inaturalist.org/observations/346408767)、[631418762](https://www.inaturalist.org/observations/346408771)、[631418868](https://www.inaturalist.org/observations/346408775) 均见幼虫露出筒巢。三组是同一观察者同日所摄，缺少具体拍摄时刻，无法确认有三个不同个体。
- 29 张历史图均有原观察和匹配的图库文件。[477844175](https://www.inaturalist.org/observations/265979893) 原观察提到 *Thysania agrippina* 的饲养，[考纳斯动物博物馆](https://zoomuziejus.lt/en/cpt-news/exhibit-of-the-month-white-witch/)亦报道了 2025 年巴拿马幼虫。此图只支持幼虫展示，不据此认定最早发现或完整连续发育。[543693214](https://www.inaturalist.org/observations/301707481) 是蜉蝣若虫，鉴定讨论引述的[论文](https://doi.org/10.1080/01650424.2025.2504916)确有 *Acanthametropus nikolskyi* 的重描述，核对限于题录，未根据论文重鉴标本。

### 蜉蝣的两个有翅阶段

针对历史图 320355075 的疑点，追加检查当时库内全部带 `adult` 或 `subimago` 值的蜉蝣目，前者 34 张、后者 9 张。逐一按整图分辨率查看、验证文件摘要并回查原观察，记录于 `winged_mayflies`。所有照片均未标为成虫检索表样本。以下保留意见优先于前文初查结果。仅凭普通照片常难核实翅膜微毛和成熟程度。

| 证据 | 独立复查结论 |
| --- | --- |
| [295294722](https://www.inaturalist.org/observations/170268544) | *Paraleptophlebia submarginata* 原观察标成虫，前翅横脉深色、中央有明显浅区。这一组合对应[检索表第 52 页及图 28](https://www.ephemeroptera-galactica.com/pubs/pub_e/pubelliottj1983p1.pdf#page=56)的亚成虫特征。另两张来源标亚成虫的 279725502 和 488956788 可见相似斑纹。建议保留原标签供追溯，暂停作为成虫例图、跨虫态证据或训练样本，不自行改判。 |
| [320355075](https://www.inaturalist.org/observations/183610232) 和 [341908034](https://www.inaturalist.org/observations/194501916) | 两张 *Callibaetis* 都标成虫，前翅后缘有一列细毛。[Edmunds 与 McCafferty 的综述](https://ephemeroptera-galactica.com/pubs/pub_e/pubedmundsg1988p509.pdf#page=2)指出多数种亚成虫有此结构，部分例外。[同属分类研究](https://www.ephemeroptera-galactica.com/pubs/pub_n/pubnietoc2008p229.pdf#page=1)说明成虫也可有翅斑。无法排除亚成虫，建议暂缓用作区分阶段的依据。 |
| [687993264](https://www.inaturalist.org/observations/376294318) | 三个现行鉴定均为 *Ephemera varia*，讨论曾因翅面难见而考虑 *E. blanda*，后凭体色倾向前者。建议保留来源历史，种级比较和诊断待核。 |
