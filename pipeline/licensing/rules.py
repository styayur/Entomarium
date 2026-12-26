"""License classification rules (spec 3.2). Rule-driven, no inference.

Distinguishes database-level, record-level and media-level licensing. Anything
ambiguous or unverified goes to quarantine, never to the release package.
"""
from __future__ import annotations
from dataclasses import dataclass
from .. import config

CANONICAL_LICENSE_URLS = {
    "cc0": ("CC0", "1.0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    "cc-by": ("CC BY", "4.0", "https://creativecommons.org/licenses/by/4.0/"),
    "cc-by-sa": ("CC BY-SA", "4.0", "https://creativecommons.org/licenses/by-sa/4.0/"),
    "cc-by-nc": ("CC BY-NC", "4.0", "https://creativecommons.org/licenses/by-nc/4.0/"),
    "cc-by-nd": ("CC BY-ND", "4.0", "https://creativecommons.org/licenses/by-nd/4.0/"),
    "cc-by-nc-sa": ("CC BY-NC-SA", "4.0", "https://creativecommons.org/licenses/by-nc-sa/4.0/"),
    "cc-by-nc-nd": ("CC BY-NC-ND", "4.0", "https://creativecommons.org/licenses/by-nc-nd/4.0/"),
}


@dataclass
class LicenseDecision:
    code: str
    allowed: bool
    tier: str            # release | resource-layer | quarantine | denied
    reason: str
    name: str = ""
    version: str = ""
    url: str = ""
    attribution_required: bool = True
    commercial_use: bool = True

    def to_dict(self) -> dict:
        return {
            "code": self.code, "name": self.name, "version": self.version,
            "url": self.url, "redistributable": self.tier in ("release", "resource-layer"),
            "commercial_use": self.commercial_use, "tier": self.tier, "reason": self.reason,
            "attribution_required": self.attribution_required,
        }


def classify_photo_license(license_code: str | None, attribution: str | None = None) -> LicenseDecision:
    """Decide redistribution eligibility from the PHOTO-level license code.

    The observation-level license is NOT trusted here — callers must pass the
    individual photo's license_code (verified against the API record).
    """
    code = (license_code or "").strip().lower() or "none"
    name, version, url = CANONICAL_LICENSE_URLS.get(code, ("Unknown", "", ""))

    if code in config.ALLOWED_RELEASE_LICENSES:
        return LicenseDecision(code, True, "release", "photo-level license on release allow-list",
                               name=name, version=version, url=url,
                               attribution_required=(code != "cc0"),
                               commercial_use=True)
    if code in config.CONDITIONALLY_ALLOWED:
        return LicenseDecision(code, False, "resource-layer",
                               "conditionally allowed; excluded from default release package",
                               name=name, version=version, url=url)
    if code in config.DENIED_LICENSES:
        return LicenseDecision(code, False, "denied", f"license '{code}' not redistributable for release",
                               name=name, version=version, url=url, commercial_use=False)
    # unknown -> quarantine, never release (spec 3.2)
    return LicenseDecision(code, False, "quarantine", "unrecognised / ambiguous license",
                           name=name or "Unknown", version=version, url=url)
