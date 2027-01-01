# Ecology 证据复核与范围

## 准入

2026-12-26 UTC 冻结[首批断言摘要与结论](https://github.com/styayur/Entomarium/blob/v0.5.0/data/ecology/review.json)。交叉复核由另一个自动化代理逐条对照来源。审核者不具备人工专家身份。原始候选 102 个物种、223 条陈述、15 组关系。加上独立核对的透翅蛾飞行拟态共 239 条。按学名、iNaturalist ID、上级谱系和馆藏大图逐条核对，限分类状态 aligned、来源正文支持的物种级陈述。引文范围、地区或阶段没有资料支持时保留空白或明确说明限制。

| 处理 | 条数 | 复查方法 |
|---|---:|---|
| 可用物种陈述 | 178 | [双语内容](https://github.com/styayur/Entomarium/blob/v0.5.0/data/ecology/accounts.json)中按 id 关联 review.evidence，核对原始索引、段落、内容 SHA-256 和资料网址 |
| 可用种间关系 | 8 | 两端均为已核属种组合，保留方向、阶段、实验设计与适用边界 |
| 名称待核 | 40 | 名称与名录未充分对齐 |
| 只有摘要且范围不足 | 8 | 摘要不足以支持当前描述 |
| 名称和范围均待核 | 4 | 同时有两类问题 |
| 范围不足 | 1 | 等待更直接的正文证据 |

隔离项仅存索引、散列和原因。没有把未通过复核的内容作为可用陈述分发。以审定后的陈述和来源为构建输入，初稿全文与第三方论文不随发行包提供。候选稿摘要用于识别具体审查批次。检查程序不能自动确认生物学真伪。

- 纠正原索引 28.1、36.0、40.1、72.1、78.2、81.1、P3、P6。改写涉及季节峰值、栖息地、昆虫阶段和两次独立试验的区别。35.2 与 94.0 的文字已复查，分类名仍待对照，继续隔离。
- 重新取得 [Sympetrum infuscatum 的研究](https://www.jstage.jst.go.jp/article/kontyu/14/3/14_KJ00009548541/_pdf/-char/en)和[瓢虫捕食实验](https://www.jstage.jst.go.jp/article/aez/44/2/44_2_215/_pdf/-char/en)的全文。核对材料、方法和结果后接受 89.0、89.1 和 P3。捕食试验的七星瓢虫限论文所指亚种，不能用馆藏图认定亚种或推断野外频率。
- [伦敦自然史博物馆的英国花园观察手册](https://www.nhm.ac.uk/discover/british-garden-wildlife.html)七月段落描述 Sesia apiformis 飞行拟态。保留模型为胡蜂，未推断具体种或保护效力。访问受限、验证页或 TLS 错误不计作成功读取，部分正文由出版机构、Europe PMC 或已索引的可核读段落提供。来源链接和直连可用性可能变化。

## 练习与使用边界

[补充资料](https://github.com/styayur/Entomarium/blob/v0.5.0/data/ecology/supplement.json)的 27 条说明和 27 道题独立[复核](https://github.com/styayur/Entomarium/blob/v0.5.0/data/ecology/field-review.json)，其中 4 条说明、3 道题修订后采纳。生活史 8 题含 5 种完全变态与 3 种不完全变态，生境 6 题、形态功能 6 题、生态关系 7 题。cycle-water 和 habitat-shift 考查同一化蛹环境，按不同考点统计时最多计一次。排序练习和重试不另算。仅卵鞘题使用已目视核对的热点。图片不能证明内部是否有活卵。

80 个物种对应 9 组生境标签、27 条生境陈述和 15 条分布陈述。其中 22 个地区标签为原生 10、引入 9、入侵 2、仅文献地区 1。主资料和练习合计 95 个不同引文 URL。27 条补充说明与主资料有交叉。不得按条数将两者直接累加成研究发现数。

[地理核查](geography-v0.5.zh-CN.md)另有 314 条可用观察，对应 202 个来源种级 ID。其中 70 条观察的 44 个 ID 仍待名录核对，界面单列提示。仅 30 个已核资料种同时有公开月份或大洲信息。其余 172 个观察来源 ID 均未计入 80 个资料种。页面不绘制坐标或推断边界。

## 许可和重建

科学描述使用项目自行撰写的双语文字，按 CC BY 4.0 提供。只链接参考文献和必要的书目信息。原出版物、数据库、图片和观察记录保留各自权利。观察者署名与图像作者独立。CC0 仅适用于项目有权提供的结构化部分。

在 `v0.5.0` 的独立检出目录中安装该版依赖后，从根目录依次运行 `python -m pipeline.build`、`python scripts/gen-notices.py`、`python scripts/verify-release.py`、`python -m unittest discover -s tests` 和 `python scripts/acceptance.py`。两次独立复核分别采用 PYTHONHASHSEED 314 和 876，生成的两个公开 JSON 均与清单字节一致。负例覆盖篡改结论、阶段逆序、错误配图、待审物种、无效地区类型、缺失证据、署名错配和已隔离行复用。

