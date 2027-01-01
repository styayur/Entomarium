# v0.3 形态图谱增补核查

2026-12-26 UTC 核对了[原始图谱](https://github.com/styayur/Entomarium/blob/v0.3.0/data/morphology/atlas.json)、[馆藏媒体记录](https://github.com/styayur/Entomarium/blob/v0.3.0/data/media/media.json)与全图文件。此次由代理比对资料、查看图像并复查坐标，尚无昆虫学专家签字。原有词条和检索规则的范围见[上一版核查记录](atlas.zh-CN.md)。

## 增补内容

| 项目 | v0.2 | v0.3 | 净增 |
| --- | ---: | ---: | ---: |
| 独立双语词条 | 87 | 126 | 39 |
| 有图示的词条 | 37 | 60 | 23 |
| 按引用标识去重的资料 | 28 | 60 | 32 |
| 标注位置 | 210 | 275 | 65 |
| 有标注的唯一照片 | 151 | 188 | 37 |
| 目级代表型规则 | 12 | 12 | 0 |

39 个新增词条均标为 `auxiliary`，资料核对状态为 `source-checked`，置信范围为 `teaching`。每条都有双语定义、适用范围、正例、反例、观察限制和出处。它们帮助读者比较局部结构。单独命中一个词条不足以判定科或种，也不增加目级检索规则数。

## 图像与证据边界

本轮使用 48 张已有照片，其中 11 张已有其他标注。每个位置以整幅 WebP 左上角为原点，用图宽和图高分别归一化横纵坐标，以短边归一化半径。先看整图，再将定位圆叠到局部放大图上复查。已剔除被遮挡、无法确认或与已有标记过近的候选位置。媒体引用和完整 WebP 的 SHA-256 已逐张核对。

| 目 | 本轮涉及照片 | 新增标注 | 有图示的新增词条 |
| --- | ---: | ---: | ---: |
| Coleoptera | 12 | 16 | 7 |
| Diptera | 4 | 4 | 1 |
| Hemiptera | 9 | 16 | 4 |
| Hymenoptera | 6 | 9 | 3 |
| Lepidoptera | 10 | 10 | 3 |
| Odonata | 5 | 8 | 4 |
| Orthoptera | 2 | 2 | 1 |

按核对时的来源记录，28 张照片有成虫标签，涉及 39 处标注。另 20 张的阶段字段为空，涉及 26 处标注。后者仅说明照片中可见的结构，不据此补录阶段、性别或提升题库权限。结构范围较大的标记用于引导读者查看整图，触角相对长度等特征仍需回到全图比较。

16 条新增词条本轮仅有文字和参考资料。比如，蜻蜓后翅基部部分脉序被足遮挡，未标翅三角室。食蚜蝇翅膜出现反光时无法可靠辨认假脉，未据图推断存在或缺失。配图数量不计放大视窗，也不把定位点折算为独立的诊断证据。

## 对照实例

- `med:777563855` 的革片、楔片和膜片分别定位。参看[北达科他州立大学半翅目讲义](https://lamp.ndsu.edu/~rider/Pentatomoidea/Teaching%20Systematics/Lecture%20Notes/lecture%2019%20Hemiptera.pdf#page=2)及[加州大学河滨分校盲蝽资料](https://faculty.ucr.edu/~legneref/identify/miridae.htm)。须沿结构边界确认楔片，三角形斑纹本身不能作证。
- `med:777823497` 的后腹柄节与腹锤分别定位。参看[密西西比昆虫博物馆工蚁检索表的图 1](https://www.mem.org.msstate.edu/Researchtaxapages/Formicidaepages/ant.publications/Ant_Key_subfamilies_USA.pdf#page=1)。图示可用于理解腰节结构，资料中的地域检索结论不推广到全球。
- `med:777783871` 的复眼间距、翅结和结前横脉分别定位。参看[蜻蜓目翅脉讲义](https://lamp.ndsu.edu/~rider/Pentatomoidea/Teaching%20Systematics/Lecture%20Notes/lecture%2007%20Odonata.pdf#page=1)及[北卡罗来纳州立大学春蜓科资料](https://genent.cals.ncsu.edu/insect-identification/order-odonata/family-gomphidae/)。先确定翅结再看前缘横脉，图中没有记录横脉总数。
- `med:775003097` 标出后翅透明区。[北卡罗来纳州立大学鳞翅目检索资料](https://genent.cals.ncsu.edu/kwik-key-lepidoptera13/)列举了部分天蛾也有透明翅的情形。因此需结合体态和翅形比较。

## 离线复验

在 `v0.3.0` 的独立检出目录中安装该版依赖后，从根目录运行以下两条命令。第一条返回 126 条术语、275 处标注、188 张有标注的照片、12 个目级代表型和 60 项资料。第二条通过 9 项测试，包含七个目的样例归属、热点坐标、原图哈希、双语字段、证据引用与规则冲突检查。测试不判断外部链接实时可达性。

```sh
python -m pipeline.atlas
python -m unittest discover -s tests -p test_atlas.py -v
```
