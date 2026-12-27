# Changelog

## Unreleased · Road to Naturalis

Internal dataset 0.10.0 adds 29 photographed species, 15 descriptive terms, Darwin Core observation export, reviewed photo viewpoints and portable session records. Five distinct test observations support a limited transfer exercise. The source snapshot, visual review and acceptance history are recorded in [the development report](docs/NATURALIS.zh-CN.md).

## v0.9.0 Phylogeny

Explore a cited order-level phylogeny, compare ancestors under competing topologies, inspect homology and convergence, and practise within evolutionary branches. Adds a phylogeny API resource and evidence links.

## v0.8.0 Ontogeny

Explore nine cited species life cycles, compare stages across independent observations, and practise stage identification, sequence and metamorphosis.

## v0.7.0 Biodiversity

Adds licence-aware source discovery, a Zoraptera record, more specimen views and life stages, and extended comparative keys and morphology.

## v0.6.1 Assurance

Create scoped sessions with saved selections, photo and lineage questions, marked anatomy, cited field exercises and local review. Close the previous cycle with the accepted v0.2 LCP exception.

## 0.6.0 · Entomogenesis

- Study one photograph across classification, anatomy, identification, comparisons, ecology and training. The workbench keeps evidence and licence links beside observations.
- Publish a versioned static API and a portable open-data archive with a graph, JSONL, CSV, schemas, credits and a standard-library verifier. Version 1 has 4,775 nodes and 9,401 directed edges.
- Bind 95 bilingual teaching statements to 56 sources. Revise 36 statements and refresh 166 legacy explanations without changing any answer or photo. Keep separate source determinations and checklist states.
- Verify table bytes before use. Keep held-out observations out of direct training links. Test the graph offline and on narrow screens.
- Add specimen, scientific correction and rights review paths, a snapshot regression check and withdrawal tracing. Update build and test dependencies and pin CI to Node 26.14.0.

## 0.5.0 · Ecology

- Explore habitats, seasonal and range evidence, life stages and documented interactions for 80 species.
- Show credited occurrence histograms by continent and month, withhold sensitive and uncertain locations and link four field exercises to reviewed sources.
- Cite Chinese names for all 24 orders. Keep older photo and progress records available offline.

## 0.4.0 · Discernment

- Bring 24 orders into the gallery. Keep adult keys within their documented scope.
- Add five modes with photo-linked feedback, delayed review, unseen observations and portable local progress.
- Repartition three paired comparisons to prevent leakage across training and transfer.

## 0.3.0 · Taxonomy

- Explore a bilingual tree of 724 nodes, inspect the name evidence and follow a checked branch to a specimen or an adult family comparison.
- Add 97 photographs, 39 terms and 65 local marks. Start downloading the first photograph in parallel with the corpus.

## 0.2.0 · Morphology

- Versioned observation evidence, checked photo regions, adult key with uncertainty and backtracking, dual image bench and bilingual glossary.
- Frozen incremental intake with two-level licence checks. Quarantine disputed determinations and hidden evidence.
- Repair the offline build, duplicate answer choices, collection limit, cache scope and image attribution. Check all shipped WebP bytes and observation splits.
- Counts and review limits are recorded in docs/CONSTRUCTION-REPORT.zh-CN.md.

All notable changes to **Entomarium** are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — Specimen (2026-12-26)

First public release: an offline-capable, bilingual (zh-CN / en) insect-taxonomy
learning game built entirely on real, licence-clean specimen & observation
photographs — no generative-AI animals, no fabricated data.

### Added
- **Data pipeline** (`pipeline/`): reproducible, resumable Discover → Fetch →
  Normalize → License-Audit → Taxonomy-Reconcile → Dedup → Media-Validate →
  Annotate → Review → Package → Publish. Primary source iNaturalist with
  **photo-level** CC0 / CC BY re-verification.
- **Release dataset** (`app/public/data/`): **12 orders · 270 species imaged ·
  389 images · 291 quizzes · 12 confusable groups**, 100% provenance-complete
  (per-image attribution, source URL, SHA256, perceptual hash) and 100%
  licence-explicit.
- **Web app** (`app/`): static TypeScript/Vite SPA with five modes —
  Taxonomy, Morphology, Comparison, Dichotomy key, Collection — plus About;
  bilingual chrome, light/dark, installable PWA with offline base cache.
- **Acceptance gates** (`pipeline/build.py`, `scripts/verify-release.py`,
  `scripts/acceptance.py`): 15 hard data gates + a 40-check deep acceptance
  instrument; the build refuses to emit a release that fails any gate.
- **Tests**: Vitest unit (10) + Playwright e2e (12) covering boot, every route,
  answer flow, favourites, language switch + persistence, collection search,
  mobile/desktop layout, PWA/offline, and network/console/a11y hygiene.
- **P0 open-data audit** (`docs/audit/`): 13-source feasibility & licence study
  with tiered MEASURED / SAMPLED / UNKNOWN verdicts.
- **CI/CD** (`.github/workflows/`): `ci.yml` (data · app · e2e · Pages) and
  `codeql.yml` (Python + JavaScript/TypeScript); Dependabot for npm, pip and
  Actions.
- Licensing: **AGPL-3.0** source, **CC0** project-authored structured data,
  **CC BY 4.0** original content; third-party photographs retain their own
  licences (`ATTRIBUTIONS.json`, `THIRD-PARTY-NOTICES.md`).

### Notes
- Scientific names reconciled against the iNaturalist ranked lineage; the order
  name is canonicalised by taxon id (e.g. Phasmida → Phasmatodea).
- Chinese common names are community-contributed and flagged
  `community-unverified`; morphology / key / comparison text is textbook-consensus
  and labelled `curated-teaching`.

## [Unreleased]
- v0.2.0 — **Morphology**: expanded trait vocabulary, per-order diagnostic
  illustrations, and a full interactive dichotomous key (see
  `docs/DELIVERY-REPORT.zh-CN.md` § v0.2 roadmap).
