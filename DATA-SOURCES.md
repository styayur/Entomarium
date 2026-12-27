# Data Sources

## Primary release source
- **iNaturalist** — research-grade observations, filtered to photo-level CC0 / CC-BY, with per-photo
  license re-verification, SHA256 integrity, perceptual-hash dedup and full ranked lineage.
  Release build: 2026-12-27T15:44:46+00:00 · v0.10.0.

## Taxonomic names

Bánki, O., Roskov, Y., Döring, M., Ower, G., Hernández Robles, D. R., Plata Corredor, C. A., Stjernegaard Jeppesen, T., Örn, A., Pape, T., Hobern, D., Garnett, S., Little, H., DeWalt, R. E., Miller, J., Orrell, T., Aalbu, R., Abbott, J., Abreu, C., Acero P, A., et al. (2026). Catalogue of Life (2026-08-26 XR). Catalogue of Life Foundation, Amsterdam, Netherlands. https://doi.org/10.48580/dgyy9

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected names, parent usage keys and references. Crosswalk status assigned by Entomarium.
Retrieved via GBIF and ChecklistBank. Third-party names and links retain their original terms.

## Anatomy ontologies

[AISM, 2026-02-14](https://github.com/insect-morphology/aism) · Giulio Montanaro, István Mikó, Jennifer C. Girón, Luis A. González Montaña, Sergei Tarasov.
[COLAO, 2024-06-21](https://github.com/insect-morphology/colao) · Aaron Smith, Giulio Montanaro, Jennifer C. Girón, Ryan Lumen, Sergei Tarasov.
Both ontology subsets retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected English labels, definitions and identifiers with editorial Chinese summaries. Source versions and OBO digests are in atlas.json.

## Ecological evidence

The project supplies original bilingual descriptions (CC BY 4.0). Literature is cited only.
Source titles, links, scope and sections are in ecology.json. No external publication is relicensed.
Each observation in geography.json retains its own licence and observer credit.
The project filtered records and reduced precision to month and continent. No coordinates are included.

## How compliance is enforced
1. Server coarse filter `photo_license=cc0,cc-by` (does not replace client check).
2. Client verifies each photo's own `license_code` ∈ {cc0, cc-by}; anything else is dropped.
3. License, author, source URL, retrieval time and SHA256 recorded per image (schema-enforced).
4. Build gate rejects any release record with a non-allow-listed license or missing provenance.

## Sources assessed in v0.1 before the crosswalk
Registered with measured/estimated tiering in `docs/audit/`. Reasons vary: name-only backbones
(GBIF, Catalogue of Life, ITIS), no redistributable images (GBIF occurrences), key-required
(Smithsonian bulk), share-alike or NC/ND terms, or access restrictions (AntWeb/Plazi).
