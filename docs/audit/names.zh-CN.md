# 中文名首批证据核查

核查日为 2026-12-26 UTC。此批在 [冻结分类](https://github.com/styayur/Entomarium/blob/v0.2.0/data/intake/taxa.jsonl) 中优先选取常见、
容易产生地区差异或已有形态配图的种。逐条核对来源中同一行或相邻标题下的中文名与拉丁双名，
再以 iNaturalist ID、学名、species 等级同时比对冻结分类与本地分类输出。
本次由代理执行资料复查，无人工专家签字。

[名称证据索引](https://github.com/styayur/Entomarium/blob/v0.2.0/data/taxonomy/name-evidence.json) 共有 **23 条记录，18 个种级节点，9 个目，13 份资料**。
另外 304 个种级来源节点没有纳入本轮。分母为采集侧 322 个种级节点，
其中可能有争议名称、未配图或需合并的记录，不能当成已确认物种数。
本批 15 个物种至少有一个外部写法与核查前馆藏中文字符串逐字一致。
这里保留了简繁体差异，不将同一个物种的多个用名重复计种。

| grade | 条数 | 该字段支持的说法 |
| --- | ---: | --- |
| authority | 14 | 所列大陆主管机构的正式标准、公开名录或机构条目采用此写法，限该来源的范围 |
| regional | 5 | 香港或台湾地区机构使用的中文名，按原字形保留 |
| literature | 4 | 研究机构报道、湿地公园规划或保护区调查中可定位的写法，可供对读 |

`region` 标示用名材料的地域，不能当作物种分布。以上三类资料都不证明某个名称全国唯一，
也不认证馆藏图像的物种身份。已有社区名及其来源保留原来审核状态。无明确同名证据时允许
只显示学名，不根据英文俗名猜中文名。有效日期或现行标准状态不在本次核查范围内。

## 有差异的处理

- *Dolycoris baccarum* 的馆藏名为“烟草斑须蝽”。[林业行业标准附录 B](https://lcj.yn.gov.cn/uploadfile/s37/2025/0512/20250512033957323.pdf)
  代码 C15408100005 与 [青岛地方标准表 D.1 第 53 项](https://amr.qingdao.gov.cn/zwgk/tzgg/202407/P020240705371018335512.pdf)
  均采用“斑须蝽”。前者保留社区状态，后者作为有来源的机构用名。
- *Mantis religiosa* 的馆藏名“薄翅螳”比
  [九龙湿地公园名录第 12 项](https://zjjcmspublic.oss-cn-hangzhou-zwynet-d01-a.internet.cloud.zj.gov.cn/jcms_files/jcms1/web3657/site/attach/0/464da8c1202a410fa10fa62497df8fd6.pdf#page=233)
  “薄翅螳螂”少一字。暂不将简写直接升级。
- *Solenopsis invicta* 在 [深圳市地方标准](https://amr.sz.gov.cn/attachment/1/1260/1260407/10488719.pdf#page=11)
  中使用“红火蚁”，[台湾植物疫情通报系统](https://phis.aphia.gov.tw/article-1-148-194)
  使用“入侵紅火蟻”。馆藏已有“入侵红火蚁”，不把繁简转换结果算作独立核查。
- *Periplaneta americana* 的林业代码 C12201015005 用“美洲大蜚蠊”，
  [怀远四方湖调查附录 VII 第 15 项](https://www.ahhy.gov.cn/group2/M00/05/FF/wKgQF2UnoSaAF37yALKczGDHHuw210.pdf#page=169)
  的“美洲大蠊”与原馆藏字符串一致。保留两条证据。
- [香港蝴蝶名录](https://bih.gov.hk/filemanager/newsletter/tc/upload/42/HK_Biodiversity_Issue_No28.pdf)
  可核 *Zizina otis* 的当地用名“毛眼灰蝶”，本批没有单独确认大陆名录。
- 林业代码 C12201015010、C12201015015 使用 *Periplaneta*，
  本地相关分类采用 *Validiblatta*。未核完属级组合变更，不据种加词转移中文名。
  同理，不把 *Locusta migratoria* 的某个亚种名套用到全部飞蝗。

## 追溯与复验

索引只记录中文名与接受核查的拉丁双名之间的事实对应、来源标题、URL 和定位说明。
`scope` 为本项目编写的核查边界。只链接原网页，不随包再分发资料的图像、表格或描述文字。
原始出版物的许可由各自权利人决定。代码和资料页号保存在核查范围或 URL 中。
发现页面修订、分类拆并或名称争议时保留本次对应，暂停受影响条目的优先展示并重核。

复现首批数据时，在 `v0.2.0` 的仓库根目录运行以下检查。首次核查时还比对了 `data/taxonomy/taxa.json`，
三份数据的 ID、学名和等级均一致。以下脚本只读采集侧，便于后续重建前重复执行。

```python
import json
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

taxa = {
    f"inat:{t['id']}": t
    for t in map(json.loads, Path("data/intake/taxa.jsonl").read_bytes().splitlines())
}
batch = json.loads(Path("data/taxonomy/name-evidence.json").read_bytes())
assert batch["schema_version"] == 1
rows = batch["records"]
assert len(rows) == len({(r["taxon_id"], r["zh"], r["region"]) for r in rows})
for row in rows:
    taxon = taxa[row["taxon_id"]]
    assert taxon["rank"] == "species" and taxon["name"] == row["scientific_name"]
    assert row["grade"] in ("authority", "regional", "literature")
    assert row["region"] in ("CN", "HK", "TW")
    assert row["source"] and row["zh"] and row["scope"]
    assert urlsplit(row["url"]).scheme == "https" and urlsplit(row["url"]).hostname
ids = {r["taxon_id"] for r in rows}
print(len(rows), len(ids), len({taxa[i]["ancestors"]["order"][0] for i in ids}))
print(len({r["url"] for r in rows}), Counter(r["grade"] for r in rows))
```
