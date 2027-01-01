# iNaturalist 六个分类节点的独立复核

2026-12-26 UTC。此记录由另一工程代理从来源重新查询，未改动采集文件。
**分类名交叉核对完成。七项上游标记的正文仍待确认。**
本次复核没有人工专家签字，不能代替科学发行批准。

## 范围与查询

以 [taxa.jsonl](https://github.com/styayur/Entomarium/blob/v0.2.0/data/intake/taxa.jsonl) 中 `unresolved_flags > 0` 的分类节点为入口。
[官方分类 API 的六节点查询](https://api.inaturalist.org/v1/taxa/47157,47201,47208,47219,119989,633860)
于 16:04:05 UTC 返回 HTTP 200，逐项复现名称、等级、活跃状态、非临时状态和未解决标记数。
[官方说明](https://help.inaturalist.org/en/support/solutions/articles/151000015334-overview-on-resolving-taxon-flags)
说明分类旗标可以请求增补、改名、迁移或拆分，亦可能只是尚未结案。
不能把节点标记解读为所有后代或相应照片都已被质疑。

本次逐一访问下表的标记详情入口，16:08:16–16:08:26 UTC 均返回 HTTP 403。
[官方 v2 接口定义](https://api.inaturalist.org/v2/api-docs) 的 `/flags` 只有 POST 操作，
`/flags/{id}` 只有 PUT 和 DELETE 操作，本次未发起任何写请求。
截至复核时无法核实具体旗标 ID、请求事项或处理进度。下文对名称冲突的判断来自独立资料，
无法把它们归因于这些未读旗标。

## 分类身份与依赖范围

用学名、分类等级和 Insecta 限定 [GBIF 严格匹配](https://api.gbif.org/v1/species/match?name=Lepidoptera&rank=order&class=Insecta&strict=true)，
六项均为 EXACT、ACCEPTED。表中 GBIF 链接指向
[GBIF Backbone Taxonomy](https://api.gbif.org/v1/dataset/d7dddbf4-2cf0-4f39-9b2a-bb099caae36c)
的对应记录。该数据集元数据 `pubDate` 为 2023-08-28，名称匹配不能取代较新的专科研究。

| 节点 | 标记详情及未决数 | GBIF | 采集名下种级节点 | 观察 | 照片 |
| --- | --- | --- | ---: | ---: | ---: |
| [Lepidoptera](https://www.inaturalist.org/taxa/47157) | [47157 · 2](https://www.inaturalist.org/taxa/47157/flags) | [797](https://api.gbif.org/v1/species/797) | 40 | 45 | 60 |
| [Hymenoptera](https://www.inaturalist.org/taxa/47201) | [47201 · 1](https://www.inaturalist.org/taxa/47201/flags) | [1457](https://api.gbif.org/v1/species/1457) | 41 | 57 | 69 |
| [Coleoptera](https://www.inaturalist.org/taxa/47208) | [47208 · 1](https://www.inaturalist.org/taxa/47208/flags) | [1470](https://api.gbif.org/v1/species/1470) | 25 | 37 | 55 |
| [Apis mellifera](https://www.inaturalist.org/taxa/47219) | [47219 · 1](https://www.inaturalist.org/taxa/47219/flags) | [1341976](https://api.gbif.org/v1/species/1341976) | 1 | 4 | 4 |
| [Stagmomantis carolina](https://www.inaturalist.org/taxa/119989) | [119989 · 1](https://www.inaturalist.org/taxa/119989/flags) | [1404940](https://api.gbif.org/v1/species/1404940) | 1 | 2 | 2 |
| [Hierodula transcaucasica](https://www.inaturalist.org/taxa/633860) | [633860 · 1](https://www.inaturalist.org/taxa/633860/flags) | [4514087](https://api.gbif.org/v1/species/4514087) | 1 | 2 | 2 |

将 [photos.jsonl](https://github.com/styayur/Entomarium/blob/v0.2.0/data/intake/photos.jsonl) 的 `order` 或 `taxon` 与上表节点 ID 关联。
蜜蜂的四份记录也在膜翅目中。按 ID 取并集后有 108 个种级来源节点、143 个观察、188 张图
（141 张 CC BY，47 张 CC0）。这些数字描述依赖范围，不能当作新确认的物种数或下架数量。

## 三个种级标记及关联异名

**Apis mellifera** 在 [ITIS](https://www.itis.gov/servlet/SingleRpt/SingleRpt?search_credRating=all&search_kingdom=every&search_span=containing&search_topic=Scientific_Name&search_value=Apis+mellifera)
及 [Catalogue of Life 经 GBIF 展示的记录](https://www.gbif.org/taxon/FN46) 中均为有效种名。
支持膜翅目、蜜蜂科、蜜蜂属。保留来源标签，并限制照片推理到目级。不能由图像补出亚种、品系或原生地。

**Stagmomantis carolina** 在 [Catalogue of Life](https://www.gbif.org/taxon/VDX9P)
和 [EPPO](https://gd.eppo.int/taxon/STAMCA) 中的二名法与属、科一致，但命名人分别作
Johansson 和 Linnaeus。另有 [Johannson 拼写记录](https://www.gbif.org/taxon/4ZGRN)。
保留无命名人的来源学名，隔离命名人字段分歧，不能重复计种或静默补全。

**Hierodula transcaucasica** 存在实质性的物种范围冲突。iNaturalist 另有活跃种
[H. tenuidentata 566382](https://api.inaturalist.org/v1/taxa/566382)，本批也有三张图。
GBIF 骨架将 [4514087](https://api.gbif.org/v1/species/4514087) 与
[1405923](https://api.gbif.org/v1/species/1405923) 分作两个接受种。
而 [IUCN Red List 于 2026-07-28 发布的清单](https://api.gbif.org/v1/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3)
将 [118892125_1](https://api.gbif.org/v1/species/176602571) 明列为
[118892125](https://api.gbif.org/v1/species/176602569) 的异名。
[2026 年伊朗属级修订](https://doi.org/10.3389/finsc.2026.1757219)
支持所研究的伊朗材料同种，作者指出更广地理范围仍需修订。
不能据此强行归并全球记录，也不能让两套名称同时增加独立物种数。
保留两个原始 ID 和来源学名，5 张图仅进入目级范围，排除种级题目和物种生态外推。
复核时构建输出中的 5 条媒体均为 `inat:48112` 和 `order_only`。

## 对应媒体与复查

三个有标记种及关联名称 566382 的 11 张全图另做了目视检查。下表每个数字均为媒体 ID
去除 `med:` 前缀后的值，括号链接为观察记录。卵鞘样结构属于图像可见范围，
不用于改写原始发育期注释。

| 来源节点 | 图片和观察 | 教学边界 |
| --- | --- | --- |
| 47219 | [777947277](https://www.inaturalist.org/observations/421864832)、[777946469](https://www.inaturalist.org/observations/421864529)、[777946246](https://www.inaturalist.org/observations/421864462)、[777879037](https://www.inaturalist.org/observations/421831266) | 前两张图标注翅、腹、胸的位置，不用照片裁定亚种 |
| 119989 | [777852712](https://www.inaturalist.org/observations/421818788)、[776713992](https://www.inaturalist.org/observations/421266913) | 首张可见捕捉足。第二张仅见卵鞘样结构 |
| 633860 | [777111313](https://www.inaturalist.org/observations/421458287)、[776179042](https://www.inaturalist.org/observations/421010164) | 两张均仅见卵鞘样结构。勿套用成虫检索 |
| 566382 | [777077655](https://www.inaturalist.org/observations/421442298)、[777074067](https://www.inaturalist.org/observations/421440460)、[777074116](https://www.inaturalist.org/observations/421440460) | 后两张属于同一观察。不能把三张当作三个独立个体 |

抽查初期 `q:o776179042` 将卵鞘样图像用于一般认目练习。复查构建输出时上述三张卵鞘样图片已无题目引用。
后续需保持该限制，避免把未知发育期自动视为成虫。

16:09:47–16:10:02 UTC 对六节点关联并集及 566382 的两条额外观察复查。
把观察 ID 去重排序，每批 25 个请求 [iNaturalist 观察 API](https://api.inaturalist.org/v1/observations/421864832,421864529,421864462,421831266,421818788,421266913,421458287,421010164,421442298,421440460)。
6 次请求全部 HTTP 200，145 个观察全部回收。按清单逐图比对 191 项，通过情况如下。

- 191 项观察分类均处于活跃、非临时状态，社区 ID、学名、等级和所属目吻合。质量均为 research，
  `num_identification_disagreements` 均为 0，观察的 `flags` 均为空。
- 191 个图像 ID 均能在对应观察中定位，未发现隐藏状态、图像标记或审核动作。
  逐图 `license_code` 与 `attribution` 均与采集投影一致。此处仅复核媒体元数据。
  文件字节和许可版本由发行管线另验。未保存观察原始响应及精确地点。

## 复现与后续处理

本次输入为 335 条分类记录和 653 条照片记录。请在 `v0.2.0` 的仓库根目录运行下列 Python 片段，
可检查两个输入文件的 SHA-256（换行统一为 LF）并列出全部关联媒体与对应观察。
在线复查只需以这些行中的观察 ID 替换上面的查询示例。

```python
from pathlib import Path
from hashlib import sha256
import json

def rows(name, expected):
    raw = Path("data/intake", name + ".jsonl").read_bytes().replace(b"\r\n", b"\n")
    assert sha256(raw).hexdigest() == expected, "Changed input, repeat review"
    return [json.loads(line) for line in raw.splitlines()]

taxa = rows("taxa", "49a286bc1ae92f036f6ecc358712fb783c22369aa7144004259c0f7694344557")
photos = rows("photos", "4e2434434127862a0ac1f8bb161f15df1d1ddec411b7fbf818ab30a0434dce54")
flags = {t["id"] for t in taxa if t["unresolved_flags"]}
for p in photos:
    if p["order"] in flags or p["taxon"] in flags | {566382}:
        print(p["order"], p["taxon"], f'med:{p["photo"]}', p["observation"])
```

待有权访问的复核者取得七条原文，应逐项记录标记 ID、涉及的分类范围和关联媒体，
区分新增下级节点、名称/命名人修订、分类拆并和媒体问题。凡影响已用证据的请求，
需重新审核相应图像、断言、计数、题目与许可。上游标记的增加或减少都不能自动视为已审核。
