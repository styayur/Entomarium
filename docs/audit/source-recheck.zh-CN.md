# Morphology 补充来源复测

2026-12-26 16:04–16:06 UTC。在施工机以匿名 HTTPS GET 做小样本查询，启用证书校验，使用带项目网址的 User-Agent。Smithsonian 使用公开示例键。仅抽查元数据，不取回这些来源的媒体或个人位置，不加入公开数据包。下文不把搜索结果数当作物种数或可用图片数。

## 接口与许可

|来源|实测证据|当前决策与复查条件|
|---|---|---|
|GBIF|[名称匹配](https://api.gbif.org/v1/species/match?name=Apis+mellifera) 200，*Apis mellifera* Linnaeus, 1758 为接受种，ID 1341976，EXACT，置信分 99。 [含静态图的观察](https://api.gbif.org/v1/occurrence/search?taxonKey=1341976&mediaType=StillImage&limit=3) 200，3 条来自同一 [iNaturalist 数据集](https://www.gbif.org/dataset/50c9509d-22c7-4a22-a47d-8c48425ef4a7)，共 7 个媒体条目|3 条观察与各自所有媒体均为 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)，全部排除。其他记录须独立核对数据和媒体授权、原始发布者、作者、来源链接和 DOI，依 [数据用户协议](https://www.gbif.org/terms/data-user) 注明出处。按 [GBIF API 规范](https://techdocs.gbif.org/en/openapi/) 遇 429 降速，大批量改走下载任务|
|Catalogue of Life|[项目 3](https://api.catalogueoflife.org/dataset/3) 200，版本为 project。别名路径 `/dataset/COL` 返回 404。改用 [COL26 数据集 317069](https://api.checklistbank.org/dataset/317069) 与 [名录搜索](https://api.checklistbank.org/dataset/317069/nameusage/search?q=Apis+mellifera&rank=species&limit=2)，均 200|2026-12-18 发布，版本 2026，DOI [10.48580/dh22g](https://doi.org/10.48580/dh22g)。API 许可字段为 `cc by`，未附版本。按 [COL 元数据及引用要求](https://www.catalogueoflife.org/data/metadata) 复查版本和贡献清单；网站页脚许可不能直接替代子数据集或图片授权。仅用于名称交叉核对，未批量导入|
|ITIS|[学名检索](https://www.itis.gov/ITISWebService/jsonservice/searchByScientificName?srchKey=Apis+mellifera) 的 www 和裸域均在 TLS 握手时出现 `UNEXPECTED_EOF_WHILE_READING`，无 HTTP 状态|未验证任何 TSN。[服务目录](https://itis.gov/ws_searchApiDescription.html) 与 [法律声明](https://www.itis.gov/privacy.html) 区分 ITIS 自产公有领域数据和第三方保留权利材料。待 TLS 可用后按学名、TSN、有效性及上级分类复查|
|Smithsonian Open Access|[搜索接口](https://api.si.edu/openaccess/api/v1.0/search) 仅请求一次，参数 `q="Apis mellifera" AND online_media_type:"Images"`、`rows=3`、`api_key=DEMO_KEY`。HTTP 429，`OVER_RATE_LIMIT`，立即停止|等待限额恢复或使用项目注册键。依据 [开发者说明](https://www.si.edu/openaccess/devtools) 和 [开放获取 FAQ](https://www.si.edu/openaccess/faq)，逐一确认对象与媒体本身的 CC0 标记，保留馆藏编号、来源和机构署名。仅有 CC0 元数据不足以批准配图|
|Biodiversity Heritage Library|[API v3](https://www.biodiversitylibrary.org/api3?op=PublicationSearch&searchterm=Insecta&format=json) 无键请求得到 401，未取得书目。旧报告记录的 TLS 故障本次未复现|按 [API 文档](https://www.biodiversitylibrary.org/docs/api3.html) 申请有效键，再查书目和具体页。依据 [版权说明](https://about.biodiversitylibrary.org/help/copyright-and-reuse/) 审核版本、供稿馆、权利持有人、授权链接和适用地域，排除限制商用或授权不明的材料|
|Wikimedia Commons|[分类内前三个文件](https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=categorymembers&gcmtitle=Category%3AApis+mellifera&gcmtype=file&gcmlimit=3&prop=imageinfo&iiprop=url%7Csha1%7Cextmetadata) 返回 200，两份 Flickr Commons 来源和一份 BY-SA|依 [Commons 重用指南](https://commons.wikimedia.org/wiki/Commons%3AReuse) 核实权利链、作者、许可原文和派生条件。批量查询遵守 [Wikimedia API 政策](https://foundation.wikimedia.org/wiki/Policy%3AWikimedia_Foundation_API_Usage_Guidelines/en)，保持可识别的客户端并尊重动态限额。此次三项均未准入|

## 样本与判断边界

* GBIF 的 [5938027989](https://www.gbif.org/occurrence/5938027989)、[5938028393](https://www.gbif.org/occurrence/5938028393)、[5938029592](https://www.gbif.org/occurrence/5938029592) 各挂 1、3、3 条媒体。媒体作者依次为 Hope Abercrombie、Linda Arandas、Carole BERNARD。与主源重复时应按原始观察 ID、照片 ID 和内容散列联查。
* COL26 的接受种 FN46 归于 Insecta、Hymenoptera、Apidae、Apis，与 GBIF 样本一致。搜索同时返回了植物 *Litsea mellifera*。未发布的项目搜索则用不同 ID `FbSEHQAovydD10IjCQrJ5` 指示该蜜蜂。后续联接必须锁定名录版本、比较完整学名和祖先，禁止按首条结果或种加词自动并名。本次只交叉核查一个学名。
* Commons 的 [51447383](https://commons.wikimedia.org/?curid=51447383) 和 [51447386](https://commons.wikimedia.org/?curid=51447386) 署名 Texas State Archives，元数据称无已知限制，链接到 Flickr Commons 使用说明，缺乏确定的授权版本或公有领域依据。[96383245](https://commons.wikimedia.org/?curid=96383245) 署名 Dsdugan，适用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，可商用及改编，需署名、标明修改且改编贡献须遵循相同许可。不能据此认定整套独立汇编自动受同样许可约束。暂未建立改编文件的同许可分发方案，单独隔离。
* 未从本次抽样确认 COL、ITIS 和 BHL 的通用数值速率上限。上线采集前应按对应接口及账号的实际政策另审。一次成功响应不能保证下次获取时仍有相同条目、权限或作者声明。

## 核查指纹

下列 SHA-256 针对本次 HTTP 响应经传输解压后的原始字节，未重新排序 JSON 字段。这些值仅标识本次取样，不作为日后实时 API 的固定期望值。原始响应含第三方内容或地点，故不放入公开仓库。

|查询|UTC|SHA-256|
|---|---|---|
|GBIF 名称|16:04:17|`57f3b348b14444c35f1a3164a913eee7b47f6783dacad47d3788ec892b8ace11`|
|GBIF 观察|16:04:46|`5e584e4b40d8eac169249072949af92755c158b0eb8707133b3af16cc5ef49d6`|
|COL26 元数据|16:05:46|`f0be1afd9e042a74a5af0c1d7c34eef94078e46b8cd5e057380f89eff223e272`|
|COL26 名称|16:05:48|`8d6aadeba78f42b9e0e80779dcbf0fd113700c992099d16c4a60746c9f732561`|
|Commons 文件|16:04:31|`b45a81323c309edb2a5f6c9c22fc37a733a2b2cb3c6b3e0bb0e39f30fb14847d`|
|BHL 401|16:04:30|`be79a3f4d50a7dddf91faf3152829e6c32646c78b4fa223cbe5d24db01d2a9c8`|
|Smithsonian 429|16:04:15|`c12031bd88922161b4da820bccdb42f25c31124af399203f578b3aad295a4f13`|

主源核查见 [摄入记录](intake-v0.2.zh-CN.md)。另行运行 `python -m pipeline.intake_stage --recheck` 已在线复取受控词表、335 个分类节点及 653 条图片的观察和许可元数据，一致性检查通过。此命令未重新下载 JPEG。
