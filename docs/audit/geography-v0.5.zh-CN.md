# Ecology 观察地域与月份核验

本快照统计的是馆藏关联的 iNaturalist **观察记录**。每条观察只计一次。大洲表示记录出现的区域，月份表示记录中的观察月。记录不足以证明完整分布、原生或引入属性、种群密度、年度活动周期或某个物种的活动高峰。

## 覆盖

2026-12-26 UTC 从 773 张公开照片关联出 600 条观察。先核查观察许可，369 条 CC BY、156 条 CC0 可进入初筛。另 65 条 CC BY-NC、3 条 CC BY-SA、7 条未声明开放授权，全部排除。再排除 6 条仅确认到目和 1 条复合群鉴定。对剩余 518 条观察以及涉及的 308 个种级节点，按最多 25 个 ID 一组重新请求 [iNaturalist API](https://api.inaturalist.org/v1/docs/)，串行间隔至少 1.1 秒。

|结果|条数|含义|
|---|---:|---|
|公开|314|202 个物种，215 条 CC BY、99 条 CC0|
|有大洲|311|大洋洲 132、北美洲 48、欧洲 46、南美洲 42、亚洲 35、非洲 8|
|有月份|314|其中 172 条在 12 月，样本时间分布明显偏斜|
|仅有月份|3|来源区域层级与观察直接标注不一致，大洲留空|
|未公开|286|大洲、月份、观察者字段均为空|

## 权利与隐私

[观察记录与照片各自有独立许可](https://help.inaturalist.org/en/support/solutions/articles/151000175695)。依据 [iNaturalist 许可模块](https://github.com/inaturalist/inaturalist/blob/main/app/models/shared/license_module.rb) 的版本映射，只公开 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 和 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 的观察投影。每条公开记录带观察者账号、原观察链接和观察许可代码。顶层提供许可名称、链接及字段缩减说明。账号指记录者，不能据此推定该记录中的图片版权归属。图片授权另见[图级证据](https://github.com/styayur/Entomarium/blob/v0.5.0/data/intake/photos.jsonl)。

同时检查观察者选择及平台设置的两类[位置隐私](https://help.inaturalist.org/en/support/solutions/articles/151000169938)。若任一端标为私密、模糊或缺少可核对字段，或者观察不可映射、分类存在保护信号、来源身份或许可发生变化，连月份一并移除。明确为开放或未设置隐私选项，仍需通过其余核查。

核查[保护等级定义](https://github.com/inaturalist/inaturalist/blob/main/app/models/taxon.rb)，遵循保守筛选。任何已知地区存在保护标志、非开放的分类隐私或接近受威胁及以上记录都阻止公开。即使只在其他地区标记，或存在无法排除敏感性的状态也暂缓。进入公开候选须有空的保护状态列表，或列表各项都明确为开放、LC 且对应值为 10。列表缺失时留空。空列表仅表示本次来源没有提供相应状态，不能当作安全或无保护的证明。

原因可以重叠。518 条核查中，204 条未公开，包括保护状态需复核 124、位置隐匿 51、分类保护风险 29、分类位置隐私 24、威胁提示 9、分类标记 6、不可映射 1。其余 82 条在许可或物种身份初筛时排除。复核结果与来源票据分开保存。

## 字段与复核

1. 将观察直接提供的地点编号集合与 [iNaturalist Places 名录](https://www.inaturalist.org/places/inaturalist-places.csv.zip) 的标准行政级别求交。依据[地点模型](https://github.com/inaturalist/inaturalist/blob/main/app/models/place.rb)核对大洲类型 29、行政级别 −10。再以 [Places API](https://api.inaturalist.org/v1/places/97389,97391,97392,97393,97394,97395?geom=false) 独立核对这 6 个大洲的 ID、名称和类型。跨级检查只用于发现冲突。只保留直接存在且唯一明确的大洲编号。没有通过国名、地名、照片、经纬度、观察者或分类名反推大洲。
2. 月份直接取观察详情中的月字段，要求为 1 到 12 之间的整数。未从提交时间或更新时间推算。所有时间戳都是来源核查时间，未保存具体观察日、观察年份、地点自由文本或大洲以下的地域编号。
3. [离线输入](https://github.com/styayur/Entomarium/blob/v0.5.0/data/ecology/geography.json)包括全部 600 条观察的审核结果。[独立票据](https://github.com/styayur/Entomarium/blob/v0.5.0/data/ecology/geography-source.json)保留两份输入的 SHA-256、命中分类与观察的批量查询、响应散列、查询时间和阻断状态。原始响应含精细地点等字段，不入库。响应摘要仅标识本次查询，后续请求可能因来源变化而产生不同摘要。
4. [构建代码](https://github.com/styayur/Entomarium/blob/v0.5.0/pipeline/geo.py)逐图匹配许可、账号、公开分类 ID、观察链接及源档版本。构建检查撤回、重复或缺失、时间倒置、与本批核验时间不符、隐私阻断被删改和输入散列不一致。过期判定相对于冻结的来源批次，未凭本地时钟断言远端数据仍然有效。更新照片档案或保护状态后必须重新核验。
5. 在 `v0.5.0` 的独立检出目录中安装该版依赖后，从根目录运行 `python -m unittest -v tests.test_geo`，在离线条件下复核覆盖、授权、隐私层级、署名、失效记录及篡改拒绝。只将 `build_geography(media)` 返回的公开投影交给界面，严禁直接发布审核输入。
