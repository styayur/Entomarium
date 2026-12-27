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

JSON proposals share `schema_version` 1 and `source` with the fields below.

- For `kind` of `taxonomy` supply `taxon`, `rank`, `current_name`, `proposal`, `authority_version`, `locator` and `competing_evidence`.
- For `kind` of `morphology` supply `trait_id`, `media_id`, `full_sha256`, `x`, `y`, `r`, `locator` and bilingual fields `name`, `definition`, `scope`, `limit`, `positive`, `negative`. Use zh-CN and en. Coordinates are fractions of the full derivative measured from its top left. Radius is a fraction of the short side.
- For an ecological correction, link the fact or relationship ID, region, stage and cited passage in this issue. Distinguish observations from literature ranges.
