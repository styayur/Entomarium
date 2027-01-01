# Morphology 形态图谱核查记录

核查日为 2026-12-26 UTC。数据见 [atlas.json](https://github.com/styayur/Entomarium/blob/v0.2.0/data/morphology/atlas.json)，
离线校验见 [atlas.py](https://github.com/styayur/Entomarium/blob/v0.2.0/pipeline/atlas.py)。本记录描述代理执行的文献比对与图像检查，
没有昆虫学专家签字，也不构成独立审核通过的凭证。

## 范围与数量

词表含 87 条独立中英文记录，覆盖头部和感觉器官、口器、胸部、足、翅及翅脉、
腹节和附肢、体表、发育与性二型。其中 12 条描述代表型，直接参与目级检索。
28 项参考资料按 ID 在词条中引用。每条给出适用范围、定义、正反例、局限和教学置信级。
双语表述为本项目编写，中文术语仍需专业审校。不同语言、别名和旧版入门卡不重复计数。

从已有图像中分目抽查 192 张，首轮选出 226 个候选位置。第二轮逐处查看局部与位置中心，
校正 24 处坐标，排除 16 处目标不清、被遮挡或可能误认的位置。保留 151 张图的 210 处标注，
涉及 37 个不同词条。未给另外 50 条强配示意图。例如判断鳞片需要足够的细节，
蜻蜓型的眼、触角和翅脉组合也无法用单个圆圈表达。没有将局部视窗计作新增照片。
这些是结构定位记录，不能把 210 处一概解释为独立的诊断证据。

| 目 | 有标注的唯一图像 | 标注 |
| --- | ---: | ---: |
| Blattodea | 14 | 22 |
| Coleoptera | 13 | 21 |
| Dermaptera | 13 | 20 |
| Diptera | 13 | 22 |
| Hemiptera | 10 | 13 |
| Hymenoptera | 9 | 12 |
| Lepidoptera | 15 | 17 |
| Mantodea | 14 | 17 |
| Neuroptera | 13 | 16 |
| Odonata | 14 | 19 |
| Orthoptera | 13 | 18 |
| Phasmatodea | 10 | 13 |

## 证据的读法

- `sources` 提供资料标题和原文链接。`traits[].sources` 为该条教学断言的出处。
  主要依据 [NC State 外部形态实验](https://genent.cals.ncsu.edu/students/lab-schedule/1455-2/)，
  [成虫目级特征表](https://genent.cals.ncsu.edu/wp-content/uploads/2015/05/SpotID2.pdf)
  和相应的分目教学网页。旧教材中划分目的方式未用于改动馆藏分类骨架。
  只链接文献，没有复制网页插图或整段检索表。
- `source-checked` 表示代理据所列材料比对了教学内容。`confidence: teaching` 限定用途。
  `supporting` 提供一个典型形态的支持依据，`auxiliary` 帮助观察和定位。
  检索问题通过 `trait_id` 继承正反例、出处和适用范围。此键面向典型成虫，
  仅在 12 个代表型之间提供候选。否定一项只排除该典型形态。
  未观察到、无法确定和明确不符需分开处理。全部否定时没有支持的候选。
- `visual-checked` 表示已在原图及局部检查结构。坐标相对于解码后全图左上角，
  x、y 分别按宽、高归一化，r 按短边归一化。坐标不编码性别或物种诊断。
  图像的原始来源、贡献者和许可由 `media_id` 指回发行媒体清单。
  替换图像、改变目标签或重编码全图后，原位置需复核，不能只改哈希让门禁通过。

## 易误判的实例

- `med:777753615` 的纵纹覆翅外形像甲虫。比对
  [密苏里州自然保护部门](https://mdc.mo.gov/discover-nature/field-guide/handsome-trig-red-headed-bush-cricket)
  和 [北卡罗来纳州直翅目资料](https://auth1.dpr.ncparks.gov/orth/view.php?checklist_number=163.0)
  后，记录隆起纵纹和口须两项。文献所述性二型没有转换成照片的性别标记。
  引用资料的科阶元处理与馆藏口径有差异，未据此变更科名。
- `med:777423970` 螳蛉与螳螂共享捕捉足形态。参照
  [澳大利亚博物馆的辨析说明](https://australian.museum/learn/animals/insects/praying-mantises-order-mantodea/)，
  另标出该图可见的网脉。仅凭前足不能确认螳螂目。
- [蠼螋资料](https://australian.museum/learn/animals/insects/earwigs/) 揭示发育阶段也会影响尾铗形态。
  不能由弯曲程度直接反推这批照片中个体的性别。

## 复验

在 `v0.2.0` 的独立检出目录中安装该版依赖后，从根目录运行以下命令。第一条输出实测计数。第二条重读带标注的全图，
校验 SHA-256，检查证据、双语字段、检索冲突、迁移边界和异常坐标等失败路径。
这些测试不能代替逐图复核或判断资料链接当前是否仍可访问。

```sh
python -m pipeline.atlas
python -m unittest discover -s tests -p test_atlas.py -v
```
