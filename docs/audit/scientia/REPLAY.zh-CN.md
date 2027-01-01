# Scientia 开发版复算

本目录及其基准归档只用于研究。程序遵循仓库 `LICENSE`。图像、署名和使用限制见 `ATTRIBUTIONS.json`、`data/review/scientia-queries/ATTRIBUTIONS.json`、`data/morphology/museum.json` 和 `data/morphology/plates.json`。屏幕截图是同一馆藏的界面展示。请保留原作者、作品链接、许可和裁剪说明。

复现[开发版报告](report.zh-CN.md)请使用 [e10271d](https://github.com/styayur/Entomarium/tree/e10271d4b7b81c701f3ee427cf49746585f24d26)。核对正式版请使用 [v0.20.0](https://github.com/styayur/Entomarium/releases/tag/v0.20.0) 的基准包及[补充试验复算说明](prospective/REPLAY.zh-CN.md)。维护者仅为该版豁免三项未通过的科学门禁，复算仍应报告失败。

## 离线复算

使用 Node 24.24.0，在对应版本的仓库根目录运行。若使用基准包，先用包外的 `SHA256SUMS.txt` 核对 `*-benchmark.tar.gz`，再解到空目录，核对包内的同名清单并从该目录运行。没有安装应用依赖也能运行以下命令。

```sh
node scripts/identification-benchmark.mjs --rc > legacy.json
node scripts/scientia-check.mjs
node scripts/scientia-benchmark.mjs --rc --vectors > replay.json
node scripts/scientia-gates.mjs replay.json
node scripts/scientia-diagnostics.mjs > diagnostic.json
```

第四条命令 `scientia-gates.mjs` 预期返回 1。请保留其输出，再单独运行第五条诊断命令。首轮成绩在 historical.json、scores.json 和 gates.json，对应提交 bf2c009。修正头形、复眼和脉序后重测见 recheck.json、regate.json，对应 58cfb69。首轮与复测使用相同的 180 条历史观察、16 条构造对照及 61 条独立输入。R 前缀的 21 条另列于 diagnostics.json，不并入成绩。协议与初次评分均保留。重放时比较科学指标、逐例判断和候选排序，运行时间和进程内存会变化。

## 像素核验

`--vectors` 从经 SHA-256 锁定、按案例和缩略图摘要绑定的 192 字节汇总特征开始，跳过解码和描述子生成。向量不含参考名，独立于图库。58 张公开缩略图的授权和转换记录在查询目录。S005 和 S057 可见指纹，S045 含翻拍图版，不在公开包内。全量离线计分可用，全部原像素的独立再分发和重建受限。

从图像开始时，在独立 Python 3.12 环境安装项目依赖，用 PYTHON 指定其解释器。只在有权使用且逐字节符合冻结 SHA-256 时，才能将三个缺失的派生文件放入 data/cache/scientia-local/CASE.webp，或将清单中 large 图的原始字节放入 data/cache/harvest/sha256/DIGEST。CASE 为案例号，DIGEST 为清单中的 sha256。运行 `node scripts/scientia-vectors.mjs` 比对全部特征，再运行不带 `--vectors` 的基准命令。文件缺失、摘要或编码不符应停止，不允许补图或删除案例。原历史观察图及第三方页面的二次核验另需原授权缓存，历史计分不依赖这些文件。

## 实验边界

`scripts/scientia-dino.py` 仅供独立的本地 CPU 研究。下载和使用前需自行核验权重与运行时条款。仓库、应用及归档均不分发权重。配置和精确摘要在脚本中。研究使用 onnxruntime 1.24.4、Pillow 13.0.0、NumPy 2.5.5 及 Xenova/dinov2-small 对应修订的 onnx/model_quantized.onnx，文件位于 data/cache/scientia-dino.onnx。该项额外实验需要完整源码与 app/public/assets/thumbs，添加 `--independent` 时还需要 S005 和 S045 两个单主体案例的本地派生文件。`--ablation` 使用全部 61 例，还需 S057。不能排除基础训练污染。

运行脚本时用 --export 可以核对现有图库的全部 384 维向量。跨运行时浮点差异可能导致逐字节核对失败。用 --ablation 生成本地观察特征后，执行 `node scripts/scientia-benchmark.mjs --rc --experimental-dino` 可进行语义检索消融。此模式不进入正式评分。Python 单模型检索对照不筛低梯度，四臂对照与浏览器均保留低对比度保护。中央取景的插值实现不同，须独立报告。未加参数的主流程继续使用基础检索。

开发版检索表 1.1.0 为雄性捻翅目和具平衡棒及舐吸口器的成虫增设了两条组合。复测时需区分新增组合、既有复测和初始冻结。任何新增实验均不能替代首次独立成绩。

v0.20.0 的检索表已升至 1.2.0。新增的目级组合也使用 `body:waist` 与 `broad_base`，这两个特征不再计入诊断输出 `observed` 的科级专用特征。逐字节复核本目录的 `diagnostics.json` 时请使用上述开发快照。

追加研究采用 transfer-plan.json 中预先固定的指标。完整仓库内安装项目依赖及上述试验环境后，运行 `python scripts/scientia-transfer.py` 可从封存的 64 个汇总向量复算，不需要照片或权重。用 `python scripts/scientia-transfer.py --check` 仅检查隔离和许可。新增数据未纳入原有门禁或图库。开发快照 b1bd0ea 的本地归档先于追加研究，请在 `e10271d` 或 `v0.20.0` 树中复算该项。
