# Data Sources

## Primary release source
- **iNaturalist** — research-grade observations, filtered to photo-level CC0 / CC-BY, with per-photo
  license re-verification, SHA256 integrity, perceptual-hash dedup and full ranked lineage.
  Release build: 2026-12-26T13:36:52+00:00 · v0.1.0.

## How compliance is enforced
1. Server coarse filter `photo_license=cc0,cc-by` (does not replace client check).
2. Client verifies each photo's own `license_code` ∈ {cc0, cc-by}; anything else is dropped.
3. License, author, source URL, retrieval time and SHA256 recorded per image (schema-enforced).
4. Build gate rejects any release record with a non-allow-listed license or missing provenance.

## Audited-but-not-released sources (v0.1)
Registered with measured/estimated tiering in `docs/audit/`. Reasons vary: name-only backbones
(GBIF, Catalogue of Life, ITIS), no redistributable images (GBIF occurrences), key-required
(Smithsonian bulk), share-alike or NC/ND terms, or access restrictions (AntWeb/Plazi).
