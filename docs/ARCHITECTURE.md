# Architecture

The project is a static Vite application under a project-relative base. A hash route owns the active view. The observation bench accepts media, trait, with and withTrait as URL query parameters inside the hash. The key accepts media. A route can therefore be bookmarked on Pages without server rewrites.

## Offline build

Inputs to `python -m pipeline.build` include the tracked data/derived/specimen.json (baseline lineages and pair assignments), data/derived/media.jsonl, the admitted snapshot under data/intake, data/morphology/atlas.json, teaching content in pipeline/knowledge.py, and the actual two WebP renditions. The ignored HTTP cache is never an authority for release. Observation and taxon update times are recorded independently of build wall time. The manifest timestamp is the latest of the geography check, photo licence checks and media retrieval times. The build fails before publishing on missing evidence, invalid references or digest mismatch.

Review new material in staging using pipeline/intake_stage.py. Updating the baseline by running legacy pipeline.collect and pipeline.media in place is unsafe. Use a separate worktree for exploration. Propose a delta via PR and record corrections in the audit trail. Keep legacy source files as immutable evidence. A change in pixels requires new visual review of affected coordinates.

## Runtime

The store indexes photos and taxon IDs separately from progress and favourites. The IndexedDB fallback uses a fixed key for the manifest and checks its version against the app. Other cached tables use the manifest version, file digest and name. Language changes rerender the active route. The service worker preloads the built shell, ten data tables, the knowledge graph and the phylogeny. It checks the tables and both graph resources against the manifest before activation. It also installs sample photos and limits the runtime WebP cache to 92 entries. A change in the bundled asset names or manifest changes the worker version. The offline gallery filters the collection to retained images. Optional visual and semantic search resources are cached on demand. The user supplies any DINOv2 weights locally.

## Verification boundary

The schema describes shape. pipeline/intake.py binds observation evidence to input rows. pipeline/atlas.py checks language, citation IDs, rule coverage and image coordinates. pipeline/release_checks.py checks file bytes, ancestry, licences, observation splits and unambiguous options. scripts/verify-release.py compares attribution and manifest status. scripts/acceptance.py rereads exported data without installation. The Pages deployment also waits for the data, app, browser and CodeQL jobs on main. CI cannot certify biological identity or actual visual observability.

## Practice

The offline build joins verified regions and paired examples to photographs. Every scored answer has a unique option and a review path. Training and test sets are disjoint at observation level, including both sides of a comparison. Transfer additionally checks both photo and observation history. Practice loads on demand and the worker verifies its digest. The browser validates a backup before replacing progress, favourites and the learning schedule. Newer backups can include a fourth entry for session presets and recent results. Importing a backup without that entry preserves the existing session journal.

## Ecological evidence

Ecology and geography load through a checksum-verified reader. Their schema version and file digests belong to the shell manifest. The worker installs both for offline use. Each reviewed claim retains its taxon, source section, life stage, region, scope, limitations and editorial decision. Review digests bind the exact approved wording. Geographic records are a separate licence and privacy projection. Join a filtered result to the observation ID before displaying a photograph.
