---
name: "Specimen or additional view · 新标本或补图"
about: "Suggest a public iNaturalist record for review"
title: "[Specimen] "
---

Only public identifiers and source links belong here. Please omit image files, precise locations and private information. 请勿上传原图、精确地点或个人信息。

## Public record

- Observation URL and numeric observation ID
- Numeric photo ID and exact photographer credit as shown by the source
- Scientific name, inat taxon ID, uncertainty and supporting visible features
- Separate licence URLs for the photo and observation, including version
- Value of this view and any competing interpretation

## Intake fields

If submitting JSON, supply `schema_version` 1, `kind` of `specimen`, `source`, `observation`, `photo`, `taxon`, `scientific_name`, `creator`, `photo_license` and `observation_license`. Use positive integers for `observation` and `photo`. Set `source` to `https://www.inaturalist.org/observations/<observation>` and `taxon` to `inat:<taxon ID>`, replacing the placeholders with the corresponding numbers. Check the two licence codes separately. The intake tool accepts `cc0` and `cc-by`. A maintainer will independently verify both rights layers and obtain any eligible renditions.

See the [contribution guide](https://github.com/styayur/Entomarium/blob/main/CONTRIBUTING.md).
