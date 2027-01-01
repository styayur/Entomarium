# Scientia 图像检索模型卡

## 功能边界

引擎在本地寻找可供比对的图像，先按观察号去重，再按目、科、属或种聚合。纯图像模式不作分类判断。评分是特征相似度，未经概率校准。没有在本项目训练或微调权重，不转发照片。基础模式无需权重。可选模式只接收指定的本地 ONNX 文件。v0.20.0 的工作台可为同一标本选择 1 至 4 张静态 JPEG、PNG 或 WebP 图像。每张至多 16,000,000 字节、3200 万像素，短边至少 64 像素，长边至多 32,768 像素。多视角检索取每张图库图像与各输入视角相似度的平均值。跨标签页、浏览器扩展和操作系统的行为超出应用的隐私保证。

- 在 64 × 64 的 RGB 采样网格上统计 64 个颜色箱，中央区域权重为 3。另按 4 × 4 区块统计 8 个无向梯度方向，以幅值累加。分别归一化、开方并量化成 192 个无符号字节，以余弦相似度穷举检索。全局梯度过低时停止。这个阈值只覆盖低对比度的一类情形。
- 仅纳入接受名对齐、研究级、非痕迹的图像。每一行对应 visual-index.json 的同位置媒体 ID。首次基础检索时加载 visual.bin 并核对 SHA-256。馆藏索引包含 2,979 行，共 571,968 字节。图库原图和派生图像遵守各自 CC0 或 CC BY 4.0 条款，见根目录 ATTRIBUTIONS.json。原始程序沿用项目代码许可。
- 形态特征仅在有文献、适用虫态和可见结构时支持候选。冲突降低排序，地域或生境有记录时轻微加分，缺失不减分。目、科判断单独检查成虫诊断组合和冲突。未确认单一主体、同文件记录冲突时暂停判断。图库图像的低层特征会受到背景、取景、尺度、标本板和姿态影响。颜色相似不保证亲缘关系。精确摘要只能检出同文件，不能检出所有翻拍。
- 浏览器和离线复算均用 CPU。基础检索在浏览器解码后将长边限制在 1024 像素以内。可选语义检索直接从解码图像生成模型输入。离线复算使用经核验的缩略图或封存的向量。两种像素流可能有差异。未使用 GPU 推理，未发布 GPU 性能。本轮开发对照没有独立的概率校准集，未报告 Brier、ECE 或风险覆盖曲线。后续对照在 12 个校准个体上选取送审分差阈值，也没有把分差当作正确概率。

## 非盲开发对照

运行 `node scripts/scientia-retrieval.mjs`。每个至少有两次观察的入索引物种选择索引首图，排除同观察全部照片，得到 814 次查询。并列跨越 K 时算作未命中。结果见 [retrieval.json](retrieval.json)。

| 描述子 | 目 Top‑1 / 3 / 5 | 科 Top‑1 / 3 / 5 | 种 Top‑1 / 3 / 5 |
|---|---:|---:|---:|
| 颜色 | 94 / 220 / 326 | 44 / 88 / 121 | 6 / 18 / 27 |
| 梯度 | 73 / 181 / 278 | 23 / 46 / 74 | 3 / 6 / 9 |
| 联合 | 99 / 238 / 348 | 45 / 90 / 130 | 11 / 18 / 27 |

联合描述子在目和科的三个截点上均领先。种级首位仅命中 11 次，无法支撑自动种级作答。该实验使用同一馆藏分布及已知类别，只用于选择描述子。它无法测量未知类别拒答或独立野外照片泛化。

## 查阅过的候选模型

下表记录初选时的权重、代码及训练资料。本轮仅 DINOv2 Small 做了本地 CPU 和浏览器实测。[后续 CPU 对照](prospective/report.zh-CN.md)另测了 BioCLIP、BioCLIP 2 和 BioCLIP 2.5。浏览器中的可选模型仍限 DINOv2 Small。

| 候选 | 许可与训练信息 | 适用条件与风险 |
|---|---|---|
| [BioCLIP](https://huggingface.co/imageomics/bioclip) | 模型卡 MIT，[代码 MIT](https://github.com/Imageomics/bioclip/blob/main/LICENSE)。TreeOfLife‑10M 包括 iNat21、BIOSCAN 与 EOL | ViT‑B/16 可构造分类名零样本提示或少样本原型。自然观察与标本图域偏差、既有 iNaturalist 转载重合尚未排除。 |
| [BioCLIP 2](https://huggingface.co/imageomics/bioclip-2) | 模型卡 MIT，[代码 MIT](https://github.com/Imageomics/bioclip-2/blob/main/LICENSE)。TreeOfLife‑200M 及上游 LAION 初始化 | ViT‑L/14 有较大的计算和传输需求。需核查训练子集和上游语料重复，不能由模型许可推及训练图像。 |
| [DINOv2 Small](https://huggingface.co/facebook/dinov2-small) | 通用检查点 Apache‑2.0，[上游代码](https://github.com/facebookresearch/dinov2)列明单独授权的变体。训练资料 LVD‑142M 未逐图核实 | 可比较局部 patch 表征，缺少原生文本分类器。此处只测试整图 CLS。 |
| [CLIP ViT‑B/32](https://github.com/openai/CLIP/blob/main/model-card.md) | [代码 MIT](https://github.com/openai/CLIP/blob/main/LICENSE)，公开图文对和抓取语料未提供完整逐图清单。未取得针对候选转换权重的单独许可核验 | 开放词汇检索需实测细粒度种名和中文提示偏差。暂不再分发权重。 |

## 可选语义检索

采用 [量化 ONNX 转换](https://huggingface.co/Xenova/dinov2-small/tree/c2bb04a51fab207c420665f1946016107bffc701/onnx) 的 model_quantized.onnx。文件大小 24,451,943 字节，SHA-256 为 `3afdc8bc63b50558d6e5770f5b799bb82455c2311183a2de43803f343a29d917`。转换仓库未单列权重许可，应用不附带、不代下载。用户本地选择文件并验证摘要后，才加载 [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/) 1.31.1 的单线程 WASM（14,848,852 字节），在独立 Worker 中运行。附带 [MIT 及第三方声明](../../../app/public/onnx-notices.txt)。不需要 Transformers.js、WebGPU 或云服务。未对浮点模型、GPU 或不同量化方案作性能声明。

图库以 RGB 短边 256 等比缩放、中央 224 方形裁剪和通道标准化，取 CLS 的 384 个分量并归一化。semantic.bin 以小端浮点数按 visual-index.json 的 ID 顺序存储，4,575,744 字节。图库内容和次序均由摘要锁定。浏览器的 Canvas 插值可能与 Pillow 有差异。相似度采用归一化点积，候选冲突和环境排序规则与基础检索相同。浏览器重载后须重新选择模型。图像与权重不通过 HTTP 提交。

按 [1d065ff 中的研究计划](https://github.com/styayur/Entomarium/blob/1d065ff/docs/audit/scientia/checkpoint.json) 复用 814 个开发查询，保留前 128 次独立观察，边界同分未展开时按未命中计。排除同次观察，目、科、属、种 Top‑5 分别为 792、681、479、411。排除同种全部图后，目、科、属为 772、553、147。五次相邻观察同科时，后者仅 77 对、8 错。大图库类群占优，投票没有成为判定规则。

49 例既有单主体的事后复测中，五次相邻观察同科仅 3/3 答对。这个样本小且预训练重合无法排除。独立数据的结果在模型引入前已经公开，不能用这三例替代盲测科级成绩。聚合比较见 [dino.json](dino.json) 和 [semantic-ablation.json](semantic-ablation.json)。每张图的 Python CPU 解码与向量提取中位数 33.80 ms，P95 为 44.81 ms。应用操作计时见 [浏览器记录](screens/semantic.json)，包含现场模型核验、创建 Worker、推理、排序和六图解码。

## 数据与标准

以 [OBO Foundry](https://obofoundry.org/) 版本和术语 ID 做追溯。AISM 与 COLAO 提供适用的昆虫解剖实体。未将 [HAO](https://obofoundry.org/ontology/hao.html) 的膜翅目专用约束泛化到全纲。[PATO](https://obofoundry.org/ontology/pato.html) 可用于质量描述，[Uberon](https://obofoundry.org/ontology/uberon.html) 用于跨类群比较，[BCO](https://obofoundry.org/ontology/bco.html) 用于区分采样与观察，未强制对齐近义词。现用 [JSON-LD](https://www.w3.org/TR/json-ld11/) 表达有方向关系，只在同种谓词内遍历祖先。相关术语未声明 OWL 等价或 SKOS 精确映射。当前执行本地约束检查，未声称通过 [SHACL](https://www.w3.org/TR/shacl/) 全量推理。与 [Darwin Core](https://dwc.tdwg.org/terms/) 交换时区分馆藏号、采集事件与图像标识。

[GBIF 图像指引](https://www.gbif.org/faq?question=can-i-use-the-images-i-find-via-gbif-org)要求回看提供方。伦敦自然史博物馆标本元数据 CC0 与图片 CC BY 分别检查，保留匹配警告、机构和编号。大学标本图中的精确地点或人员标签不向本项目复制发布。对 [Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) 逐件核验署名和文件页，不增加观察数。Catalogue of Life 只用于名称与谱系核对。[Smithsonian](https://www.si.edu/openaccess/faq) 仅考虑明确标出 CC0 的资产。[BOLD](https://boldsystems.org/about/citation/) 的引用说明不足以单独授权复制图片。[BHL](https://about.biodiversitylibrary.org/help/copyright-and-reuse/) 需逐卷逐项审查，[EOL](https://eol.org/docs/what-is-eol/copyright-and-linking-policy) 需回查提供者许可及转贴关系。未经逐项审查的论文图版、模型预测和语言模型生成文字均不作观察证据。
