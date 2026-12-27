# Security Policy

## Reporting a vulnerability

If you find a security issue in Entomarium, please report it **privately** via
GitHub's ["Report a security vulnerability"](https://github.com/styayur/Entomarium/security/advisories/new)
form rather than a public issue. We aim to acknowledge within 7 days and ship a
fix for confirmed issues promptly.

## Scope

Entomarium is a **static, offline-first** site with **no backend, no accounts, no
login and no payment**. There is no server-side attack surface and no user data is
collected or transmitted. The realistic concerns are:

- **XSS via rendered content.** All data is authored by the pipeline; the app
  HTML-escapes free-text fields (see `esc()` in the components) before injection.
  User-supplied strings (e.g. collection search) are treated as data, never HTML.
- **Third-party links.** Source/attribution links to iNaturalist open in new tabs
  with `rel="noopener noreferrer"`.
- **Service worker / cache.** The SW (`app/public/sw.js`) only precaches the
  same-origin app shell and release data; it never stores credentials (there are
  none) and does not proxy to third-party origins.

## Data & supply-chain integrity

- Every released image carries a **SHA256** and a **perceptual hash**; the release
  manifest publishes per-file checksums, and a `SHA256SUMS.txt` ships with the
  GitHub Release so downloads can be independently verified.
- **Licences are enforced at photo level**; NC/ND/SA and unlicensed assets are
  excluded. Re-importing data must re-run `scripts/acceptance.py`.
- Dependabot proposes npm, pip and GitHub Actions updates for review.

## Supported versions

Naturalis v0.15.0 removes Pillow from the processing pipeline and release dependencies. [GHSA-rr9w-vmjp-9cg9](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) was tracked as Dependabot alert 18 on the earlier default branch. Check the alert on the merged revision. Earlier source distributions keep their original dependency files. Build in a fresh environment with the current requirements. Record decoder tests and dependency audits independently of GitHub's alert state.

Security fixes target the [latest stable release](https://github.com/styayur/Entomarium/releases/latest). Include the affected version or commit and a minimal, redacted example.
