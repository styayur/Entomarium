# Discernment 馆藏增量核查

2026-12-26 UTC。新增 **12 目、12 科、12 属、12 种、24 张照片**，来自 17 条 iNaturalist 观察。两名自动化代理先后查看全部候选缩略图。准入范围仅含目录和馆藏，无昆虫学专家签字。24 张照片均在[成虫检索排除表](https://github.com/styayur/Entomarium/blob/v0.4.0/data/derived/adult-exclusions.json)中，无出题权限。独立读取生成结果，未见其中任一图进入成虫检索或题目。

## 覆盖与证据

在 [iNaturalist 活跃昆虫目查询](https://api.inaturalist.org/v1/taxa?rank=order&taxon_id=47158&is_active=true&per_page=100) 返回的 27 目中，按分类 ID 排除 v0.3 已覆盖的 12 目。Phasmida 仍以 Phasmatodea 显示，共用 ID 47198。每个缺口目先查 25 条以内带成虫注释的高票研究级观察，材料稀少时另查不限定阶段的观察。不同观察和图片逐条核对。这是定向取样，不能据此推断丰度或分布。

下表的照片链接指向原始观察。记录同一次观察只代表来源关联，不能证明同一个体。7 对照片来自同一观察，另 5 对来自不同观察。

|目与 iNaturalist ID|科|来源种名|照片 1|照片 2|观察关系|
|---|---|---|---|---|---|
|毛翅目 Trichoptera 62164|Limnephilidae|*Glyphotaelius pellucidus*|[192148767](https://www.inaturalist.org/observations/113747085)|[192150857](https://www.inaturalist.org/observations/113747085)|同次|
|蜉蝣目 Ephemeroptera 48011|Ephemeridae|*Ephemera danica*|[39195854](https://www.inaturalist.org/observations/25314586)|[341242085](https://www.inaturalist.org/observations/194174000)|不同|
|啮虫目 Psocodea 83187|Psocidae|*Cerastipsocus venosus*|[318658862](https://www.inaturalist.org/observations/182732297)|[318658965](https://www.inaturalist.org/observations/182732297)|同次|
|襀翅目 Plecoptera 47504|Pteronarcyidae|*Pteronarcys reticulata*|[295582148](https://www.inaturalist.org/observations/170420795)|[295582807](https://www.inaturalist.org/observations/170420795)|同次|
|广翅目 Megaloptera 47864|Corydalidae|*Corydalus cornutus*|[398900925](https://www.inaturalist.org/observations/225019982)|[701762637](https://www.inaturalist.org/observations/383420839)|不同|
|长翅目 Mecoptera 49369|Panorpidae|*Panorpa communis*|[404085915](https://www.inaturalist.org/observations/227761181)|[404085952](https://www.inaturalist.org/observations/227761181)|同次|
|衣鱼目 Zygentoma 48301|Lepismatidae|*Ctenolepisma longicaudatum*|[252508412](https://www.inaturalist.org/observations/146817798)|[682454025](https://www.inaturalist.org/observations/373427402)|不同|
|缨翅目 Thysanoptera 83201|Thripidae|*Frankliniella occidentalis*|[14827632](https://www.inaturalist.org/observations/10629194)|[14827649](https://www.inaturalist.org/observations/10629194)|同次|
|蛇蛉目 Raphidioptera 47794|Raphidiidae|*Xanthostigma xanthostigma*|[140627319](https://www.inaturalist.org/observations/85468170)|[370745441](https://www.inaturalist.org/observations/209511768)|不同|
|纺足目 Embioptera 56834|Oligotomidae|*Oligotoma nigra*|[26271164](https://www.inaturalist.org/observations/17309163)|[168673568](https://www.inaturalist.org/observations/101024798)|不同|
|蚤目 Siphonaptera 83204|Pulicidae|*Ctenocephalides felis*|[430166520](https://www.inaturalist.org/observations/241370349)|[430166554](https://www.inaturalist.org/observations/241370349)|同次|
|捻翅目 Strepsiptera 83202|Halictophagidae|*Halictophagus acutus*|[603170826](https://www.inaturalist.org/observations/332370531)|[603170850](https://www.inaturalist.org/observations/332370531)|同次|

本批另有三目暂缓引入。[Archaeognatha](https://api.inaturalist.org/v1/taxa/461443) 与 [Notoptera](https://api.inaturalist.org/v1/taxa/53795) 的源分类各有 1 条未解决标记。[Zoraptera](https://api.inaturalist.org/v1/taxa/83200) 的样本缺少有效的成虫阶段注释。以上均仅记录本次查询状态。

## 影像、许可与精度

- 只取研究等级、社区分类 ID 与当前鉴定一致、无鉴定分歧、无圈养或隐藏标记的观察。所选目和种均为现行分类节点，无未解决标记。通过 [iNaturalist 受控词表](https://api.inaturalist.org/v1/controlled_terms) 核对阶段和性别，忽略多值、负分或有异议的注释。按照片所关联的观察计，24 张均有成虫注释，雄 7、雌 6、性别未标 11。阶段和性别仅转述观察级证据。没有据此推定照片可用于教学。
- [图级许可及观察记录](https://github.com/styayur/Entomarium/blob/v0.4.0/data/intake/photos.jsonl)分别核查。图级授权包括 16 张 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 和 8 张 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。观察授权按关联图数计为 CC BY 17、CC0 7。保留 CC BY 作者与署名原文。CC0 显示观察账号的记录者身份。仅记录必要投影，排除精确位置、地名和观察自由文本。
- [原图链接、作者、处理日志与散列](https://github.com/styayur/Entomarium/blob/v0.4.0/data/intake/additions.jsonl)区分原始网址和实际处理输入。整批读取 9 份 large.jpg 及 15 份 large.jpeg。输入长边至少 640、短边至少 360 像素。保留完整画幅，生成长边至多 1100 和 420 像素的 WebP，去除元数据。输入及两种衍生文件分别核对 SHA-256。新增 48 个 WebP 合计 1,612,640 字节。
- 与原有 750 条含撤回历史的影像档案和本轮其他图联查，拒绝相同输入、64 位感知散列汉明距离不超过 8 的候选。22 张未通过技术筛选，另有 20 张在目视、构图和阶段复查后未送选，包括仅寄主胡蜂清楚、过暗、主体歧义及局部重复。保留的 295582148 和 701762637 为体前端特写，另配展示体形的照片。701762637 与其配图来自不同观察，不能当作同一个体的不同角度。

## 分类及名称

[增量核验记录](https://github.com/styayur/Entomarium/blob/v0.4.0/data/intake/expansion-v0.4.json)包含 12 对照片和观察 ID、从根到目及种的全部源祖先、复查请求时间与响应散列、双语社区名称投影。合计 80 个源节点，含展示树省略的中间阶元。初次独立复查遇到 TLS 超时，恢复后已重新获取受控词表、24 个目或种节点、根节点及全部 17 个观察，分类链与图级元数据相符。

[中文目名文献索引](https://github.com/styayur/Entomarium/blob/v0.4.0/data/taxonomy/order-names.json)分别依据《乌蒙山常见昆虫生态图鉴》和《云南昆虫名录》第 2 卷的公开目录、浙江林学院学报表 2 及中国科学院昆明动物研究所公开报道。Psocodea 采用文献写法“啮虫目”，保留源学名和 ID。按 iNaturalist 首选词、语言和有效性核对后收录 6 个简体中文、10 个英文社区种名，按未验证社区名称展示。缺失时保留学名。

独立名称对照采用 [Catalogue of Life 2026-08-26 XR](https://doi.org/10.48580/dgyy9)，固定 ChecklistBank 数据集 316165。[引用及版本](https://github.com/styayur/Entomarium/blob/v0.4.0/data/taxonomy/col-source.json)保留作者、CC BY 4.0 许可、各版检索时间和衍生文件 SHA-256。[本次响应投影](https://github.com/styayur/Entomarium/blob/v0.4.0/data/taxonomy/col-evidence-v0.4.json)保留起止两次注册表校验、12 条独立名称匹配与 12 条异名查询票据。

GBIF v2 查询提交双名、物种等级、昆虫纲及清单键，不指定目、科或属。12 种均取得互不重合的种级接受键，精确匹配且分数 100，命名规则、作者字段和所比祖先通过旧版准入条件，无同名异目标。该分数只说明名录对照情况。12 个固定版异名接口均返回 HTTP 200。核对同型或异型异名、父键、物种等级、作者及同名碰撞，8 个目标新增 55 条明确异名。旧版未取得的 7FZL4 仍留缺口。

## 复算

在 `v0.4.0` 的独立检出目录中安装该版依赖后，从根目录运行 `python -m unittest -v tests.test_intake`。本次增量核查时通过 10 项测试。[发行前更换了一张旧馆藏照片，并屏蔽了 6 个俗名](release-v0.4.0.zh-CN.md)，正式标签增加了一项对应测试，共 11 项。原 10 项覆盖照片与观察对应、两种 JPEG 后缀、祖先链、图级许可、双语名称支持、独立名录对照、篡改拒绝及用途隔离。离线重编码的 48 份 WebP 与入库文件逐字节相同。历史观察、图片和分类证据采用追加方式保存。该版生成结果为 773 张公开图片、600 条观察、315 个有图物种，涉及 24 目、120 科和 276 属。181 种有两图，133 种有三图，1 种有四图。不可把累计 334 个种名当作有图物种数。
