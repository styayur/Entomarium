# Scientific data policy

## Naturalis development

Run `python -m pipeline.expansion --limit 1 --page 1` to stage at most one new species per configured order for that page. The per-order checkpoints live under data/cache/expansion. Inspect failed requests and resume with the same arguments. Stop on rate limiting. The restricted projection deliberately excludes locations. Retain only CC0 or CC BY at both levels for new intake. The review queue confers no display rights. A reviewed addition must carry its own receipt, the dated checklist match, hashes of both renditions, and a geography hold until independent screening. Keep reviewer roles explicit.

The reviewed view selector and transfer set are bundled from data/review. Include them in withdrawal impact checks and renew the snapshot lock only after inspecting changes. A hidden character never excludes a group. Seasonal frequency in one study population cannot identify the generation of an individual. Chinese glossary translations are editorial teaching labels unless supported independently. Never infer an official Chinese name from a scientific name or a geographic label.

## Baseline rules

Use the dated iNaturalist lineage, with Phasmida displayed as Phasmatodea for the same ID. Count imaged species only at species rank. A complex, disagreement, historic alias or repeated view cannot add a species. Record competing determinations and reference versions before changing an accepted name. Taxon activity is specific to this backbone. The geographic scope and origin of a common name require a source. Community names remain explicitly unverified. Never promote one through string matching.

Each atlas claim carries a stable ID, bilingual definition, applicability, limits, examples, confidence, verification state and links to reference records. An observation supporting a taxon does not prove that all its typical traits are visible. A hotspot binds one photographed structure to one full-size derivative by SHA-256. A location alone never diagnoses a species. A photographed gall, nest or label cannot supply a visual identification question about an adult insect. Stage and sex are sourced from observation annotations only where reuse is permitted. Unknown remains null.

The key tests representative adult forms. A negative discards that form only. Missing observations remain unresolved. A match supports a candidate, never a definitive species. Comparisons inside one order use only two named reference families in the corpus. General morphology cannot resolve a novel specimen to either family without additional evidence.

Contributors should supply the record ID, taxon ID and rank, exact claim, applicability, counterexample, references, competing evidence, and a dated review note. For annotations supply the media ID, full image hash and normalized x, y and radius. Independent review must inspect the cited source and the rendered original. Record disagreements in quarantine. Do not treat automated checks or agent review as expert sign-off. Revoke approval when the source changes. Keep the previous version in Git. See [atlas audit](audit/atlas.zh-CN.md) and [intake audit](audit/intake-v0.2.zh-CN.md).
