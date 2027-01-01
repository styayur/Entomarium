# Security Policy

## Reporting a vulnerability

If you find a security issue in Entomarium, please report it **privately** via
GitHub's ["Report a security vulnerability"](https://github.com/styayur/Entomarium/security/advisories/new)
form rather than a public issue. We aim to acknowledge within 7 days and ship a
fix for confirmed issues promptly.

Security fixes target the [latest stable release](https://github.com/styayur/Entomarium/releases/latest). Include the affected version or commit, steps to reproduce the issue and a minimal redacted example. Omit private photographs, precise locations and credentials.

## Data on your device

Entomarium is a static site with no application backend, accounts or payments. Your browser requests the site, datasets, photographs and optional search resources from the host. Following a source or attribution link opens a third-party site. These requests are subject to the respective hosts’ privacy policies.

- The identification key processes your photographs and optional model locally. Saving field notes excludes the photograph.
- The browser stores preferences, favourites, practice history and progress locally. Export a backup before clearing site data. Treat exported files as personal records.
- A service worker installs the app shell, checks selected data files against the manifest and caches a sample of photographs. It also saves recently requested WebP images and some search resources for offline use. It only handles GET requests within the app’s scope. An offline device can retain an older copy until it reconnects and updates.

## What to report

Please report unsafe rendering of data or search terms, unexpected network transfers, unsafe external links, and failures to check data or replace a stale cache. Include the browser and whether the problem occurs offline. For attribution corrections and withdrawal requests, see the [contribution guide](CONTRIBUTING.md).

## Data and dependencies

- Each collection photo has a SHA-256 digest for the downloaded input, a perceptual hash and separate digests for the two WebP files. Check release downloads against `SHA256SUMS.txt` from the same release.
- Recheck rights for each photo and observation when importing records. Run the [data verification steps](CONTRIBUTING.md#reproduce-and-verify), including `scripts/acceptance.py`.
- Dependabot proposes npm, pip and GitHub Actions updates for review. Test decoders and audit dependencies independently of GitHub’s alert status.

Naturalis v0.15.0 removed Pillow from the processing pipeline and release dependencies. Earlier distributions retain their dependency files. [GHSA-rr9w-vmjp-9cg9](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) was tracked as Dependabot alert 18 on the earlier default branch. Use a fresh environment with the current requirements.
