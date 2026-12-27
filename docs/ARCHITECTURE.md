# Architecture

The project is a static Vite application under a project-relative base. A hash route owns the active view. The observation bench accepts media, trait, with and withTrait as URL query parameters inside the hash. The key accepts media. A route can therefore be bookmarked on Pages without server rewrites.

## Offline build

The input to python -m pipeline.build consists of the tracked data/derived/specimen.json (baseline lineages and pair assignments), data/derived/media.jsonl, the admitted snapshot under data/intake, data/morphology/atlas.json, teaching content in pipeline/knowledge.py, and the actual two WebP renditions. The ignored HTTP cache is never an authority for release. Observation and taxon update times are recorded independently of build wall time. The latest record check supplies the snapshot timestamp. The build fails before publishing on missing evidence, invalid references or digest mismatch.

Review new material in staging using pipeline/intake_stage.py. Updating the baseline by running legacy pipeline.collect and pipeline.media in place is unsafe. Use a separate worktree for exploration. Propose a delta via PR and record corrections in the audit trail. Keep legacy source files as immutable evidence. A change in pixels requires new visual review of affected coordinates.

## Runtime

The store indexes photos and taxon IDs, separates progress and favourites from snapshot data, and keys IndexedDB fallback entries by version and file digest. Language changes rerender the active route. The worker preloads the built shell and data, validates every data digest before activation and limits runtime photo caching. A change in the bundled asset names or manifest changes the worker version. Full offline availability applies to the verified shell, data and retained images. A cold cache cannot supply an unseen photograph.

## Verification boundary

The schema describes shape. pipeline/intake.py binds observation evidence to input rows. pipeline/atlas.py checks language, citation IDs, rule coverage and image coordinates. pipeline/release_checks.py checks file bytes, ancestry, licences, observation splits and unambiguous options. scripts/verify-release.py compares attribution and manifest status. scripts/acceptance.py rereads exported data without installation. The deployment job depends on all data, app and browser jobs. CI cannot certify biological identity or actual visual observability.

## Practice

The offline build joins verified regions and paired examples to photographs. Every scored answer has a unique option and a review path. Training and test sets are disjoint at observation level, including both sides of a comparison. Transfer additionally checks both photo and observation history. Practice loads on demand and the worker verifies its digest. Browser-only progress is versioned and import is validated before writing any of the three storage keys.

## Ecological evidence

Ecology and geography load through a checksum-verified reader. Their schema version and file digests belong to the shell manifest. The worker installs both for offline use. Each reviewed claim retains its taxon, source section, life stage, region, scope, limitations and editorial decision. Review digests bind the exact approved wording. Geographic records are a separate licence and privacy projection. Join a filtered result to the observation ID before displaying a photograph.
