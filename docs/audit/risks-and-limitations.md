# 风险与限制 · Risks & Limitations

Entomarium v0.1.0 — Specimen ｜ P0 审计配套 ｜ 2026-12-26

诚实披露发布语料与数据基础的已知弱点。每项都标注**缓解措施**，且不通过删数据、降门槛或伪造来掩盖。

## R1 — 单一来源依赖（iNaturalist）
v0.1 的全部图像来自 iNaturalist 一个平台。风险：平台策略、速率或 API 变动会直接影响可复现的重采。
- 缓解：语料随发布**完全物化**（图像、元数据、谱系、许可证、SHA256 均入包）；运行时不依赖在线 API。重采流程有缓存与断点续传。次源（Commons/GBIF/Zenodo）作为 resource-layer 备选登记，但需逐条核验后方可纳入。

## R2 — 社区驱动的物种鉴定
research-grade 仍由社区共识鉴定，单张照片对**种/科**层级存在误鉴可能。
- 缓解：教学主张以**目级**为最强安全断言；科仅作浏览元数据，不因单图考察"种/科"。易混配对（12 组）正是针对常见误鉴设计，附判别依据与"须综合触角/翅脉/头部活动度等"警示。

## R3 — 中文俗名多为社区未核验
中文名来自社区贡献，覆盖率约 40%，非权威命名。
- 缓解：统一标 `community-unverified`；科学名为权威回退；界面同时展示，避免把社区俗名当作规范中文名。

## R4 — 形态/检索/对比文本为教科书共识
这些文字是分类学教学层面的共识描述，非逐标本专家复核。
- 缓解：每条证据层标 `curated-teaching` 并附可见 caveat；不冒充原始文献级鉴定特征描述。protologue 级精确描述需回到 BHL/Plazi/专业文献（本次为 UNKNOWN/文本源，未纳入图像发布）。

## R5 — 许可证的传染性条款
GBIF 约 43.6% 的昆虫 occurrence 为 CC BY-NC（不可商用）；Commons 存在 CC BY-SA（对派生传染）与"无许可证元数据"文件。
- 缓解：发布白名单仅 {CC0, CC BY}；CC BY-SA/NC/ND/SA/缺证一律排除或隔离。CC BY 逐图保留署名（ATTRIBUTIONS.json / THIRD-PARTY-NOTICES.md / DATA-SOURCES.md）。

## R6 — 受阻数据源的取证不确定性
Smithsonian（DEMO_KEY 限流）、BHL/Naturalis/ITIS（TLS 握手失败）、NHM/AntWeb（Cloudflare 质询）判定为 UNKNOWN。
- 影响：这些**不进入发布**，故不损害发布语料的合法性；但"它们其实可用"或"其实不可用"都**未被证明**。
- 缓解：列为换环境后的优先复测项；当前结论保守写 unverified，不臆断。

## R7 — 覆盖度为"最低门槛有余量"而非"全面"
12 目、270 种、389 图满足并超过门槛，但远非昆虫多样性代表；目内分布不均（Hymenoptera/Lepidoptera 厚，Odonata 的 CC0 为 0）。
- 缓解：README/界面把 v0.1 定位为**教学样本**而非权威图库；stretch 目标（18 目/300 种/900 图）留待后续增量采集。

## R8 — 复现与运行环境
本环境对 Node（fnm PATH 不稳定）与前端构建/e2e 预览存在摩擦：Windows/E: 盘上大量小文件的构建复制偏慢，Playwright 静态预览的 base-path 服务此前出现 404（`dist/` 未成功产出 `index.html` 与数据）。
- 缓解：数据侧验收以**离线** `verify-release.py` 为准（不依赖浏览器/在线 API）；e2e 若因环境无法可靠跑通，按策略**如实报告 NOT RUN**，绝不伪造通过。

## R9 — 无 AI 生成内容（合规声明）
未使用生成式 AI 重绘或合成任何真实标本图像；全部为观察照片。设计资源（Pearlite 风格）为**原创取值**，未复制任何第三方游戏的图像/角色/音乐/代码/界面素材。
