---
name: "Scientific correction · 分类纠错或形态补充"
about: "Document evidence, applicability, counterexamples and provenance"
title: "[Science] "
---

Please share a public source and locator. Do not upload papers or precise collecting locations. 请标明资料页码、段落、图号和适用范围。

## Evidence

- Current release version, taxon, media or trait ID and exact statement
- Proposed interpretation in Chinese and English when available
- Primary reference URL, dated version and location within the source
- Applicable rank, sex, life stage, region, exceptions and contrary evidence
- Related questions, records, relationships or citations that also need review

## Intake fields

For taxonomy and morphology proposals, send one UTF-8 JSON object of at most 32 KiB. Use `schema_version` 1, `kind`, an HTTPS `source` and only the fields for that kind.

- For `kind` of `taxonomy` supply `taxon`, `rank`, `current_name`, `proposal`, `authority_version`, `locator` and `competing_evidence`.
- For `kind` of `morphology` supply `trait_id`, `media_id`, `full_sha256`, `x`, `y`, `r`, `locator` and bilingual fields `name`, `definition`, `scope`, `limit`, `positive`, `negative`. Each bilingual field must contain both `zh-CN` and `en`. Measure `x` and `y` from the top left of the full WebP as fractions of its width and height, strictly between 0 and 1. Measure `r` as a fraction of the shorter side, strictly between 0 and 0.5.
- For an ecological correction, use the issue form only. Please link the fact or relationship ID, region, stage and cited passage in this issue. Distinguish observations from literature ranges.
