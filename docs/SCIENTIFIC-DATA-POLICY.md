# Scientific data policy

## Scope and review authority

Entomarium supports open education, natural history collections and assisted identification. A source identification retains its original scope. Results are provisional. [Report corrections](https://github.com/styayur/Entomarium/issues/new) with the observation or evidence ID, field and source. Omit precise locations and personal details.

1. Automated checks validate every release record, its authority mapping, licence, attribution, hashes, references, privacy and structure. These checks do not determine a species.
2. Scientific AI review compares images, original observations and cited sources. Distinguish contact sheets from full-size inspection, species-specific evidence from higher-rank tendencies, and observed traits from inference, variation, unknown and inapplicable states.
3. A separate AI context reviews the science independently, including high-risk cases and stratified samples. Another isolated context reviews code. Record coverage, access limits, conflicts and the reviewed revision. No agent may represent a human reviewer.
4. Resolve disagreements against the original records and literature. Preserve the competing evidence, withhold uncertain labels, and quarantine unresolved identities. A majority vote cannot supply missing evidence.
5. The owner approved this process for v0.15.0. Human entomologist review is a separate optional activity. No comprehensive human specialist certification is claimed or required. Publish this limitation alongside a correction route.

Count observations by source ID. A second record does not guarantee a different individual. Retain traces and cases for teaching but exclude them from the visible-photo threshold. Suppress contested stages in all projections. A verified hotspot on an egg case concerns the case itself. Never infer a complete life history from unrelated images. A lack of stage data supplies no evidence of adulthood.

Keep record-level geography at continent and month. A separate species and country summary requires at least two distinct eligible public observers in the same country. Omit record IDs, dates, counts, exact coordinates and sensitive records from that summary. Sampling cannot establish native range. Keep regional trait codes separate from capture-site measurements.

## Reproducible intake

For collection-scale intake, start with a clean worktree and an up-to-date public build.

1. Run `python -m pipeline.harvest --pages 1 2 3` once. The queue in `data/cache/harvest/jobs.sqlite` preserves page receipts, minimal candidate records, attempts, events and reasons. Use one running intake process. A rate-limit response stops both network workers. Respect the server's retry window.
2. Run `python -I -S -B scripts/naturalis-audit.py --coverage data/cache/harvest/coverage.json`. The descriptive inventory includes unresolved names. Only distinct, checked accepted species usages contribute to the release species count. Stage gaps supported by published cycles have a separate field.
   Run `python -m pipeline.harvest --documented-stages --pages 1` to discover only gaps linked to published cycles. The source observation must carry the requested stage and species. Missing labels on other taxa alone never justify a search for a biologically inapplicable stage.
3. Run `python -m pipeline.harvest --budget 100 --depth 1`. Repeat to advance the queue. Increase depth to seek independent observations, keeping the existing taxon and authority when both remain identical. Depth includes observations awaiting review. A second view of a single record cannot raise this count.
   Use `--supplement --depth 2` for a second observation of an aligned taxon. Documented stage gaps and missing sex annotations take priority. After a network outage, use the same scope with `--retry-only` to recheck failed jobs first. Respect a server's retry interval. Two consecutive exhausted network failures pause the batch. Pending rows and recorded retry states survive a restart.
4. Compare the source record, original and renditions before granting independent approval. The `agent_thumbnail` ledger records a preliminary collection decision only. Keep photos with uncertain subjects, derivative works or conflicting evidence on hold. For offline replay, use `python -m pipeline.admit docs/audit/naturalis/visual-4.json` and then add `--write` to apply a verified delta. A fresh clone can validate published files without raw downloads. Reprocessing unpublished candidates requires the private cache.
5. Rebuild with `python -m pipeline.build`. Run `python -m pipeline.rescreen` separately to stage fresh location evidence. Review the minimal projection, proof, annotation changes and privacy holds in `data/cache/rescreen` before applying them. A new annotation difference stops the run unless an exact reviewed diff is supplied with `--reviewed`. Never publish raw responses, precise locations, database files or rejected photographs.
6. Rebuild and regenerate notices with `python scripts/gen-notices.py`. Verify the resulting files and review the changed hashes before updating the corpus lock. Use `node scripts/identification-benchmark.mjs` for the split check. Only a frozen RC uses `--rc` for scoring. An absent stage never silently becomes an adult. Explanations require an independent reading of the cited material.
7. Generate a local worksheet with `python -I -S -B scripts/review-naturalis.py data/cache/naturalis-review.html`. Inspect the local full rendition, linked original, cited record and taxonomic reference. Export notes before closing the page. Its unsigned output records observations only. Link independent review evidence to the PR and its reviewed revision.

The development command `python scripts/snapshot-open.py data/cache/snapshot` takes a clean commit and a new output directory. It creates and verifies a local data archive without photographs. It has no release or deployment privileges.

### Single-page discovery

Run `python -m pipeline.expansion --limit 1 --page 1` to stage at most one new species per configured order for that page. The per-order checkpoints live under data/cache/expansion. Inspect failed requests and resume with the same arguments. Stop on rate limiting. The restricted projection deliberately excludes locations. Retain only CC0 or CC BY at both levels for new intake. The review queue confers no display rights. A reviewed addition must carry its own receipt, the dated checklist match, hashes of both renditions, and a geography hold until independent screening. Keep reviewer roles explicit.

The reviewed view selector and transfer set are bundled from data/review. Include them in withdrawal impact checks and renew the snapshot lock only after inspecting changes. A hidden character never excludes a group. Seasonal frequency in one study population cannot identify the generation of an individual. Chinese glossary translations are editorial teaching labels unless supported independently. Never infer an official Chinese name from a scientific name or a geographic label.

## Baseline rules

Use the dated iNaturalist lineage, with Phasmida displayed as Phasmatodea for the same ID. Count imaged species only at species rank. A complex, disagreement, historic alias or repeated view cannot add a species. Record competing determinations and reference versions before changing an accepted name. Taxon activity is specific to this backbone. The geographic scope and origin of a common name require a source. Community names remain explicitly unverified. Never promote one through string matching.

Each atlas claim carries a stable ID, bilingual definition, applicability, limits, examples, confidence, verification state and links to reference records. An observation supporting a taxon does not prove that all its typical traits are visible. A hotspot binds one photographed structure to one full-size derivative by SHA-256. A location alone never diagnoses a species. A photographed gall, nest or label cannot supply a visual identification question about an adult insect. Stage and sex are sourced from observation annotations only where reuse is permitted. Unknown remains null.

The key tests representative adult forms. A negative discards that form only. Missing observations remain unresolved. A match supports a candidate, never a definitive species. Comparisons inside one order use only two named reference families in the corpus. General morphology cannot resolve a novel specimen to either family without additional evidence.

Contributors should supply the record ID, taxon ID and rank, exact claim, applicability, counterexample, references, competing evidence, and a dated review note. For annotations supply the media ID, full image hash and normalized x, y and radius. Independent review must inspect the cited source and the rendered original. Record disagreements in quarantine. Do not treat automated checks or agent review as expert sign-off. Revoke approval when the source changes. Keep the previous version in Git. See [atlas audit](audit/atlas.zh-CN.md) and [intake audit](audit/intake-v0.2.zh-CN.md).
