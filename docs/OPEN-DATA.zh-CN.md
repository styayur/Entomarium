# 开放数据说明

## 获取同一版本的数据和图片

[在线索引](https://styayur.github.io/Entomarium/api/v1/index.json)随网站更新。复现实验请从同一发行页下载文件名以 `-open-data.tar.gz` 结尾的数据包及 `SHA256SUMS.txt`。先用外层清单核对下载文件的 SHA-256，再解包并按下文校验内容。

- [Scientia v0.20.0](https://github.com/styayur/Entomarium/releases/tag/v0.20.0) 的数据包在 `plates/` 中提供 13 张教学图版，含 7 张 Wikimedia Commons 图片及 6 张伦敦自然历史博物馆图片。来源和许可见 `DATA-SOURCES.md`，图版元数据见 `morphology/plates.json` 和 `morphology/museum.json`。
- [Naturalis v0.15.0](https://github.com/styayur/Entomarium/releases/tag/v0.15.0) 的数据包没有这组图版。
- 这两版的馆藏照片均需另取同版以 `-dist.tar.gz` 结尾的应用包。`data/media.json` 中的 WebP 路径以应用包解压后的 `dist/` 目录为起点。请将两个包解压到不同目录。

## 自 Naturalis 0.15.0 起的观察记录

从内部快照 0.10.0 开始，api/v1/index.json 增列 occurrences.jsonld。校验 resources 中的字节数与 SHA-256 后，读取 @graph。使用 [Darwin Core 术语](https://dwc.tdwg.org/terms/)和 [JSON-LD 1.1](https://www.w3.org/TR/json-ld/) 本地上下文，无远程依赖。每个通过筛查的观察只输出一次。兼容层未声明为完整 DwC-A。

|字段|含义和边界|
|---|---|
|@id、occurrenceID|同一 iNaturalist 观察链接，多张照片共用|
|basisOfRecord、scientificName、taxonID|人类观察，来源学名和来源分类单元 URL。COL 对照见 taxonomy.json|
|recordedBy、license|记录者与观察许可。照片许可和署名另查 licenses.json|
|month、continent|可公开时提供。月份为 1 至 12，洲名来自已审核地理表。无精确坐标|
|lifeStage、sex|观察注释，缺项即未知。图中可能有多个个体|

在浏览器中使用 #/ontogeny?observations=inat%3A292160 打开单种档案。按 taxon_id 与 source_record_id 分组。页面只使用具有合法来源注释、种级分类与研究级鉴定的记录。阶段顺序沿用文献组，不从观察日期拼接。

## 数据包与校验

下文的 `verify-open.py` 使用标准库核对包内清单、分类映射、受限虫态、署名和交换文件。数据包内的 `SHA256SUMS.txt` 覆盖包中其余资源。数据包内的 morphology/character-matrix.json 记录字符和适用范围，review/ 下的文件将视角及不确定性绑定到派生图。卵鞘和虫瘿等迹证不能证明活体虫态。独立的 countryAggregates 仅按物种和国家或地区汇总，不能关联到单条记录。

## 发育与系统发育增量

`ecology.json.ontogeny` 中的 cycles 按来源种级 ID 关联。stages 为文献顺序，views 是独立观察，sha256 绑定原发布的全尺寸 WebP。notes 引用 sources 的具体章节。无图阶段仍可有文献记录。

`api/v1/phylogeny.json` 与 `taxonomy.json` 的 phylogeny 字段同源，另带发行 version，下载后按 index.json 的 resources 校验。root 为取样树根。nodes 指定内部节点、children、双语说明、证据等级和来源键。末端字符串关联目级 name。选择 hypotheses 条目时仅替换 Pterygota 的 children，从 root 递归读取可达节点，其他假说节点不可混入。按根至叶路径的最长公共前缀取最近共同节点。分支长度无时间含义。comparisons 中的 traits 指向 atlas 术语，answer 是从零开始的选项位置。

图谱沿用 Evidence 类型，evidence:clade:、evidence:comparison:、evidence:paper: 三类 ID 分别表示教学分支、比较和文献。about 关联取样目，uses_trait 关联结构，cites 关联出处。parent 仍仅表示分类隶属。历史版可缺少这些扩展字段和资源。

## 读取与验证

进入开放数据包的解压根目录，使用 Python 3.12 标准库离线执行下列两条命令。第一条核对十张数据表、图、许可、逐图署名和不同格式之间的一致性。第二条按来源观察去重计数，并演示由一张图找到被标注的结构、分级和出处。把图号换成其他 media_id 即可复用。缺少局部标注时只能列出实际可见的关联。

```sh
python -I -S -B scripts/verify-open.py
python -I -S -B examples/study.py med:777984524
```

教师可让学生先隐藏分类信息，放大原图指出结构，再对照下表的 hotspot 和 scope，最后比较同种的另一条观察。课程评分只评价能否指出照片上的证据。研究者可以按例程的 source 与 source_record_id 分组，另以 geography 的许可子集分析月分布。取样强度随地域、季节及上传者而变，缺记录不代表不存在。

## 接口约定

所有文本为 UTF-8。通过相对地址解析 index.json 的 tables 与 manifest。先读 data/manifest.json，核对其 api.checksums 中 index.json 的 SHA-256 和数据版号。下载资源后再核对 resources 中的字节数和 SHA-256。部署切换时若出现不一致，丢弃本批，重新读取清单。接口主版本 v1 和图的 schema_version 为 1，独立于语料版本 version。

| 文件 | 主键及含义 |
|---|---|
| api/v1/graph.json | nodes 按 id 唯一，每条 edges 由 source、relation、target 三元组唯一标识。方向表达语义，浏览器可沿反向查询。 |
| api/v1/nodes.jsonl | 一行一个节点。kind 为类型，label 与可选 zh 为显示值，source 为依据表名，confidence 是原始证据等级或用途，digest 为构图所用记录的规范 JSON 摘要。可选 url 为出处。 |
| api/v1/edges.csv | 首行列名 source,relation,target，引用节点 ID。用 CSV 读取器处理引号。 |
| api/v1/licenses.json | project 仅限项目自行授权部分。media 按图列出作者、署名、许可、来源、加工及下载输入摘要。original 指原图，sha256 对应 download，下载输入可能是缩放版本。observations 单列有公开时空摘录的观察者和许可。taxonomy 保留名录引用。 |
| data/taxa.json、taxonomy.json、orders.json | taxon_id 及树节点 id。parent、rank、status、accepted、synonyms、name_evidence 表示亲缘层级、名录比对及用名依据。以来源 ID 关联。受理名称和异名不分别计种。 |
| data/media.json | media_id 是照片号。taxon_id 联到来源鉴定，source_record_id 指向观察。files 存 WebP 路径与摘要。life_stage、sex 缺值保持未知。 |
| data/atlas.json | traits.id 对应双语术语、grade、scope、limit 与引文。hotspots.id 绑定 media_id、trait_id、full_sha256，x、y 为相对图幅的中心坐标，r 为显示范围。key 以成虫可见特征筛选候选。 |
| data/morphology.json | order_diag、trait_groups、comparison_notes 的逐条出处在 claims。order 与 index、bucket 与 key 或 group 指向原文，scope 限定适用范围。sha256 固定声明及双语内容。 |
| data/ecology.json | facts.id 和 taxon_id 约束生境、阶段、地区和来源。relationships.from 与 to 为有向关系。supplement.records 用于生活史等教学，exercises 依 record_ids 引用。 |
| data/geography.json | observation 是来源编号。continent 和 month 可为空。无精确位置。排除的时空数据不随图或照片许可补入。 |
| data/practice.json、quizzes.json | 题目 ID、照片组、标准答案、证据和训练划分。按观察分组，新模式与旧题会共用材料，不得将题目数相加当作去重数。 |

核心路径为 Media → depicts → Specimen → classified_as → Taxon。Specimen 是一条观察中的照片集合，可能包含多个个体。observed_in 指向 Observation。没有独立时空发布许可时只有来源关联。annotated_by 与 shows 连接 Evidence 和 Morphology。DiagnosticRule 经 candidate 和 uses_trait 给出候选及依据。Ecology 通过 about 和 habitat 连接分类与 Habitat。LearningItem 可指向 ConfusionGroup、照片或已核生态条目。licensed_under 指向 License。全部允许的起终点由 pipeline/graph.py 的 SIGNATURES 规定。教学证据不能代替对单个标本的专家复鉴。

## 版本与再构建

schemas 目录提供 JSON Schema，完整来源及构建工具在同一标签的源码中。源码根目录执行下列命令。构建仅消费已评审快照，不会联网补全鉴定或改写评审锁。

```sh
python -m pip install -r requirements.txt
python -m pipeline.build
python scripts/gen-notices.py
python scripts/verify-release.py
python scripts/acceptance.py --data app/public/data --assets app/public --out acceptance.json
python -m unittest discover -s tests
```

v0.5 的十张旧表经 pipeline.exchange.load_tables 读入，调用 pipeline.graph.migrate_v0(tables, "0.5.0") 可生成旧图。以 graph_delta(old, new) 生成增量，再以 apply_delta(old, delta) 验证基线摘要、目标摘要和拓扑。对调参数可生成反向差异。跨版本读取正文和许可时始终使用同版表。变更见 CHANGELOG.md。变更审核和撤回流程见源码 docs/CONTRIBUTIONS.zh-CN.md。

## 权利边界

保留 ATTRIBUTIONS.json、THIRD-PARTY-NOTICES.md 和 DATA-SOURCES.md。代码 AGPL-3.0，项目原创科学说明 CC BY 4.0，仅项目有权放弃的自有结构化部分采用 CC0。第三方名录、观察和照片的许可分别生效，须按条目保留作者、来源、许可链接及改动说明。文献链接只表明出处。精确地点、未通过的候选及受限正文均不属于公开交换内容。
