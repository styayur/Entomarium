# 补充试验复算

适用于研究快照与 [v0.20.0](https://github.com/styayur/Entomarium/releases/tag/v0.20.0)。维护者仅为 v0.20.0 豁免三项失败，复算仍返回失败。正式清单按版本重建，旧 replay.json 保留开发版摘要。请对本次生成的 local-gate-input.json 运行门禁。[预注册](plan.json)在采样前提交，[基线协议](../protocol.json)在上级目录。新队列不得替换原有门禁。以下命令从仓库根目录运行。

## 数据隔离与评估

先安装根目录 requirements.txt。建议 Python 3.12 和 Node 24.24.0。

```sh
python -m pipeline.scientia_isolation
node scripts/scientia-information.mjs > local-information.json
node scripts/scientia-prospective.mjs > local-study.json
node scripts/scientia-agreement.mjs > local-agreement.json
node scripts/scientia-strata.mjs > local-strata.json
node scripts/scientia-benchmark.mjs --rc --vectors > local-gate-input.json
node scripts/scientia-gates.mjs local-gate-input.json
```

将 `local-information.json` 和 `local-study.json` 分别与本目录的 `information.json` 和 `scores.json` 比较。`local-agreement.json` 和 `local-strata.json` 对应 `agreement.json` 和 `strata.json`。后两项是揭晓后分析。前者检查同一面板首位名称一致性，后者仅在固定图库中按索引顺序每种选择首个符合条件的查询，排除同一观察，限制参照组的虫态、性别或属。两个查询方向分别计数，不合并个体。原协议回放含计时与内存，比较门禁 JSON 而非整份日志。最后一条命令预期返回 1。核对输出是否与 [gates.json](gates.json) 一致，包括全部 28 项检查和 3 个失败项。若只看到断言失败或找不到文件，请检查版本与输入，不能仅凭非零退出码判定复现成功。

## 独立研究包

在干净的 Git 工作树执行 `python scripts/scientia-research.py data/cache/research-copy`，目标需是尚不存在的目录。脚本只生成带提交号的 open-data、ontology、benchmark 三个归档及 SHA256SUMS.txt。先按外层清单核对归档，再分别解到空目录，逐一核对各自的 SHA256SUMS.txt 及完整文件列表。进入 open-data 执行 `python -I -S -B scripts/verify-open.py`。本体包根目录含 knowledge.json、character-matrix.json、scientia-keys.json 和 family-evidence.json。进入 benchmark 根目录执行上节命令。归档解包后无需重新访问上游、下载权重或访问个人照片即可按描述符和矩阵复算。

研究包中的 specimens 仅包含 9 张已核实姿势和授权的 NHM 图片。原作者、原件、馆藏号、许可和处理方式见 [credits.json](specimens/credits.json)。它们不参与应用检索图库、训练或正式门禁计数。

前三个样本清单的 SHA-256 按 UTF-8、LF 计算。封存时只提交摘要，参考表保存在本机。先锁定按不透明编号记录的影像观察和质量，再提交推理与评估代码，随后才将参考表移入复算目录。属于单人流程隔离，采集、看图和研发由同一助手完成，未经外部盲审。照片中可能有水印和馆藏标签。未用测试标签选模型或阈值。

每个模型的 .bin 是行优先、小端 float32 余弦相似度矩阵。行顺序、列数、来源模型修订和权重摘要在 runs.json。无后缀为标准中心裁剪，-pooled 合并中心与灰色方形补边整图，-multi 对同一标本不同标准视角取单位向量的均值再归一化。DINOv2 列顺序为全部 visual-index.keys。其余模型用 panel 指定的零基下标，同列子集也用于 DINOv2 横向对照。后加的 -crop 和 -cropMean 仅用于 DINOv2 的标本定位探索，方窗取自 windows.json。位置由看图记录，未自动辨认解剖部位。

按等级取每个名称的最高相似度，跨越 K 的并列组不命中。单主体野外记录每种最多一次，按封存顺序分为开发、校准和测试。主比较仅用测试分区。分类判断需形态诊断。检索只评估候选排序和送审风险。风险表中的 margin 是第一名与第二个不同名称之差，阈值取校准组中位数，错误数除以进入送审列表的数量。开放集单列蛛形纲及混合质量对照。统计区间用 Wilson 双侧 95% 边际区间，小样本、多次比较和非随机抽样限制外推。byStage 和 bySex 使用来源元数据，未知保留。视觉排名不读取这些字段。

## 来源复核

```sh
python -m pipeline.scientia_literature --online
python -m pipeline.scientia_literature --treatment
```

逐页提取 NC State 的 Spot ID Key Characters 段，去掉标签、脚本和样式，解码 HTML 实体并折叠空白，再与 family-evidence.json 的段落摘要比对。字段是本项目按来源核对后编写的中英文结构摘要。原段落和插图不随库发布。原站内容漂移需重新核查。Plazi XML 只输出段落定位、文献标识、材料及图版引用和词法提示。任何未核实的提取结果均不进入推理。已对齐的 localTaxon 引用项目分类表的来源号，未对齐项留空。

## 有授权的本机重新编码

网络采样会随上游变化。固定复算以封存清单为准。原始野外照片均不在归档中，也不上传到任何推理服务。只有原图与清单摘要一致时才能从像素开始。保持原有 data/cache/scope 结构。W 编号缩略图及 negative/N 编号缩略图用 pipeline.validation.quality 的项目缩略图设置编码。馆藏图片用原始 SHA-256 加 .webp 命名，最长边 960、质量 84。编码器按清单验证每个输入和权重，缺失或变更即停止。重新编码须在完整的源码副本中进行，代码会读取 `app/public/assets/thumbs` 下的馆藏缩略图。下列命令会写入缓存，最后一条还会覆盖本目录中各模型的 `.bin` 与 `runs.json`。请保留封存文件，在独立工作副本中操作。

```sh
python scripts/scientia-panel.py dino data/cache/scientia-dino.onnx
python scripts/scientia-panel.py bioclip data/cache/scope/bioclip
python scripts/scientia-panel.py bioclip-2 data/cache/scope/bio2.part
python scripts/scientia-panel.py bioclip-2.5-vith14 data/cache/scope/bioclip-2.5-vith14
python scripts/scientia-similarities.py dino bioclip bioclip-2 bioclip-2.5-vith14
```

DINOv2 环境使用 ONNX Runtime 1.24.4。BioCLIP 环境使用 open_clip_torch 4.3.0、torch 2.16.0 和 torchvision 0.29.2。均用 Pillow 13.0.0、NumPy 2.5.5 和四线程 CPU。第一代使用官方 open_clip_pytorch_model.bin，后两代使用 open_clip_model.safetensors。bio2.part 是本机续传文件名，必须通过完整 SHA-256 校验。仅使用图像塔。应用不捆绑这些权重。不同 CPU、库版本和浮点路径可能影响摘要和并列结果。
