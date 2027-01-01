# 生物多样性采集与撤回 · v0.7.0

以下数量及候选图源的处置均指 Biodiversity v0.7.0。该批按来源物种计数，沿用[图像许可规则](DATA-LICENSE-POLICY.md)。后续版本的教学图版及署名见[来源清单](../DATA-SOURCES.md)。

重做发现与暂存时，请按[贡献指南](../CONTRIBUTING.md#reproduce-and-verify)准备依赖和缓存目录。前六条命令会访问网络，当前结果可能与历史快照不同。确认第一条命令成功、计划非空且不超过 400 项后再执行第二条。离线构建无需重新采集。不要提交原始响应。

```sh
python -m pipeline.biodiversity inat 48484 48548 --stage-id 4 > data/cache/plan.jsonl
python -m pipeline.biodiversity stage data/cache/plan.jsonl
python -m pipeline.biodiversity col 1371569
python -m pipeline.biodiversity gbif "Harmonia axyridis"
python -m pipeline.biodiversity smithsonian Longitarsus
python -m pipeline.biodiversity commons "Vanessa cardui"
python -m pipeline.intake_stage --help
python -m pipeline.contributions impact med:258157696
```

- [iNaturalist](https://www.inaturalist.org/pages/api%2Brecommended%2Bpractices) 按类群与受控阶段找图，观察与照片分别审查 CC0 或 CC BY。输入计划每批最多 400 张。观察号、图号、技术质量、原始字节及感知哈希、现行完整分类路径均须通过。观察级注释不推断个体身份。重查 93 张候选，剔除 38 张，包括人物背景、截图、主体过小和阶段混杂。55 张入馆，其中 21 张有独立图像散列及成虫阶段依据，可做来源谱系回忆，均排除于成虫诊断检索。新增观察在保护筛查前不公开时空字段。[复核清单](../data/intake/biodiversity-v0.7.json)
- [Catalogue of Life XR](https://doi.org/10.48580/dgyy9) 经 GBIF 核对名录标识、许可、有效双名和各级谱系。新增缺翅目 [Usazoros hubbardi](../data/taxonomy/col-evidence-v0.7.json)，中文目名见[上海师范大学](https://www.shnu.edu.cn/4a/1f/c16a608799/page.htm)。该批没有扩写异名。石蛃目和蛩蠊目各有一条未解决来源标记。
- [GBIF 媒体](https://www.gbif.org/faq?question=can-i-use-the-images-i-find-via-gbif-org) 与记录各自有许可。瓢虫样本返回 40 条媒体。[Smithsonian Open Access](https://www.si.edu/openaccess/faq) 经 GBIF 的 USNM 馆藏数据集核对 Longitarsus，返回 51 条影像，48 条注明 CC0，3 条仅标使用条件。后者排除。此接口限该数据集。
- [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons%3AReuse) 读取各文件许可、作者和原页，搜索繁忙时可查分类。Vanessa cardui 返回 20 条候选。含 HTML 的贡献者字段只作待核元数据。以上三种图源本版只进入候选审查，需补足独立物种鉴定、原页署名及跨源图号映射后才可发布。review 不代表获准。

复查来源时运行 `python -m pipeline.intake_stage --recheck`，遇撤图、鉴定或权利变化先停止该条晋级。先用 `impact` 查找公开数据中的结构化引用，再检查自由文本、历史归档和镜像。按[贡献流程](CONTRIBUTIONS.zh-CN.md)登记撤回、移除派生文件与关联教学记录，重建地理投影、清单与通知。版本更新保留旧证据。快照锁只在核对差异并确认授权后更新。

新增脉翅目科级与瓢虫属级代表型检索均附逐图证据。形态词扩充依照[内布拉斯加大学博物馆](https://unsm-ento.unl.edu/Guide/Guide-introduction/key%20tools/Glossary/Glossary.html)与[密西西比昆虫博物馆](https://mem.org.msstate.edu/Researchtaxapages/Formicidaepages/Glossary.ant.html)，只作结构描述。自动复核不构成专家重鉴。
