"""Entomarium pipeline configuration.

Central place for collection targets, license policy, HTTP behaviour and paths.
Deterministic and rule-driven (economy mode): no model calls in the data path.
"""
from __future__ import annotations
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CACHE = DATA / "cache"
DERIVED = DATA / "derived"
RAW = DATA / "raw"
RELEASE_TAXA = DATA / "taxonomy"
RELEASE_MEDIA = DATA / "media"
RELEASE_QUIZ = DATA / "quizzes"
MANIFESTS = DATA / "manifests"
APP_ASSETS = ROOT / "app" / "public" / "assets"

for _d in (CACHE, DERIVED, RAW, RELEASE_TAXA, RELEASE_MEDIA, RELEASE_QUIZ, MANIFESTS,
           APP_ASSETS / "thumbs", APP_ASSETS / "full"):
    _d.mkdir(parents=True, exist_ok=True)

VERSION = "0.20.0-dev.1"
USER_AGENT = f"Entomarium/{VERSION} (data pipeline; https://github.com/styayur/Entomarium)"
INAT_BASE = "https://api.inaturalist.org/v1"
INAT_PHOTO_BASE = "https://inaturalist-open-data.s3.amazonaws.com/photos"

# Rate limiting / retry (public API courtesy — never hammer, never bypass limits)
REQUEST_TIMEOUT = 40
MAX_RETRIES = 4
BACKOFF_BASE = 1.5          # seconds, exponential
MIN_INTERVAL = 1.1         # seconds between calls to the same host

# --- License policy (spec 3.2) ---
# Release package: only licenses that permit redistribution into a public,
# commercially-servable static site with attribution. CC-BY-SA kept OUT of the
# default release set to avoid viral-licensing entanglement on a mixed corpus;
# it lives in the audit as an "independent resource layer" candidate only.
ALLOWED_RELEASE_LICENSES = {"cc0", "cc-by"}
CONDITIONALLY_ALLOWED = {"cc-by-sa", "public-domain"}   # audit-registered, not auto-released
DENIED_LICENSES = {"cc-by-nc", "cc-by-nd", "cc-by-nc-sa", "cc-by-nc-nd",
                   "cc-by-nc-nd", None, "", "all-rights-reserved"}

# --- Image quality gates (spec 4.5) ---
MIN_LONG_SIDE = 640          # reject tiny images from the release set
MIN_SHORT_SIDE = 360
THUMB_LONG_SIDE = 420
FULL_LONG_SIDE = 1100
WEBP_THUMB_Q = 78
WEBP_FULL_Q = 84
PHASH_MAX_DIST = 8           # near-duplicate threshold (64-bit hamming)

# --- Collection targets ---
# Collection scope. Teaching and quizzes use independently reviewed evidence.
TARGET_ORDERS: dict[str, dict] = {
    "Lepidoptera":  {"id": 47157, "zh": "鳞翅目"},
    "Hymenoptera":  {"id": 47201, "zh": "膜翅目"},
    "Coleoptera":   {"id": 47208, "zh": "鞘翅目"},
    "Diptera":      {"id": 47822, "zh": "双翅目"},
    "Odonata":      {"id": 47792, "zh": "蜻蜓目"},
    "Orthoptera":   {"id": 47651, "zh": "直翅目"},
    "Hemiptera":    {"id": 47744, "zh": "半翅目"},
    "Mantodea":     {"id": 48112, "zh": "螳螂目"},
    "Blattodea":    {"id": 81769, "zh": "蜚蠊目"},
    "Phasmatodea":  {"id": 47198, "zh": "竹节虫目"},  # iNat: Phasmida
    "Neuroptera":   {"id": 48763, "zh": "脉翅目"},
    "Dermaptera":   {"id": 47793, "zh": "革翅目"},
    "Trichoptera":  {"id": 62164, "zh": "毛翅目"},
    "Ephemeroptera": {"id": 48011, "zh": "蜉蝣目"},
    "Psocodea":     {"id": 83187, "zh": "啮虫目"},
    "Plecoptera":   {"id": 47504, "zh": "襀翅目"},
    "Megaloptera":  {"id": 47864, "zh": "广翅目"},
    "Mecoptera":    {"id": 49369, "zh": "长翅目"},
    "Zygentoma":    {"id": 48301, "zh": "衣鱼目"},
    "Thysanoptera": {"id": 83201, "zh": "缨翅目"},
    "Raphidioptera": {"id": 47794, "zh": "蛇蛉目"},
    "Zoraptera":    {"id": 83200, "zh": "缺翅目"},
    "Embioptera":   {"id": 56834, "zh": "纺足目"},
    "Siphonaptera": {"id": 83204, "zh": "蚤目"},
    "Strepsiptera": {"id": 83202, "zh": "捻翅目"},
}

# Per-order discovery budget (observations fetched to discover species+media).
OBS_PAGE_SIZE = 50
OBS_PAGES_PER_ORDER = 5            # observations scanned per order for species diversity
MAX_SPECIES_PER_ORDER = 18
IMAGES_PER_SPECIES = 2

# Comparison-mode confusable pairs (spec 7.3). Each side: precise taxon name + rank.
CONFUSABLE_PAIRS = [
    {"id": "bee_vs_hoverfly", "zh": "蜜蜂与食蚜蝇", "en": "Bee vs Hoverfly",
     "left": {"name": "Apis", "rank": "genus", "order": "Hymenoptera"},
     "right": {"name": "Syrphidae", "rank": "family", "order": "Diptera"}},
    {"id": "wasp_vs_clearwing", "zh": "胡蜂与透翅蛾", "en": "Wasp vs Clearwing moth",
     "left": {"name": "Vespula", "rank": "genus", "order": "Hymenoptera"},
     "right": {"name": "Sesiidae", "rank": "family", "order": "Lepidoptera"}},
    {"id": "dragonfly_vs_antlion", "zh": "蜻蜓与蚁蛉", "en": "Dragonfly vs Antlion",
     "left": {"name": "Anisoptera", "rank": "suborder", "order": "Odonata"},
     "right": {"name": "Myrmeleontidae", "rank": "family", "order": "Neuroptera"}},
    {"id": "beetle_vs_bug", "zh": "甲虫与蝽类", "en": "Beetle vs True bug",
     "left": {"name": "Coccinellidae", "rank": "family", "order": "Coleoptera"},
     "right": {"name": "Pentatomidae", "rank": "family", "order": "Hemiptera"}},
    {"id": "butterfly_vs_moth", "zh": "蝴蝶与蛾", "en": "Butterfly vs Moth",
     "left": {"name": "Nymphalidae", "rank": "family", "order": "Lepidoptera"},
     "right": {"name": "Noctuidae", "rank": "family", "order": "Lepidoptera"}},
    {"id": "ant_vs_termite", "zh": "蚂蚁与白蚁", "en": "Ant vs termite",
     "left": {"name": "Formicidae", "rank": "family", "order": "Hymenoptera"},
     "right": {"name": "Rhinotermitidae", "rank": "family", "order": "Blattodea"}},
    {"id": "cicada_vs_katydid", "zh": "蝉与螽斯", "en": "Cicada vs katydid",
     "left": {"name": "Cicadidae", "rank": "family", "order": "Hemiptera"},
     "right": {"name": "Tettigoniidae", "rank": "family", "order": "Orthoptera"}},
    {"id": "firefly_vs_soldierbeetle", "zh": "萤与花萤", "en": "Firefly vs soldier beetle",
     "left": {"name": "Lampyridae", "rank": "family", "order": "Coleoptera"},
     "right": {"name": "Cantharidae", "rank": "family", "order": "Coleoptera"}},
    {"id": "mantis_vs_mantisfly", "zh": "螳螂与螳蛉", "en": "Praying mantis vs mantisfly",
     "left": {"name": "Mantodea", "rank": "order", "order": "Mantodea"},
     "right": {"name": "Mantispidae", "rank": "family", "order": "Neuroptera"}},
    {"id": "earwig_vs_rovebeetle", "zh": "蠼螋与隐翅虫", "en": "Earwig vs rove beetle",
     "left": {"name": "Dermaptera", "rank": "order", "order": "Dermaptera"},
     "right": {"name": "Staphylinidae", "rank": "family", "order": "Coleoptera"}},
    {"id": "robberfly_vs_sphecidwasp", "zh": "食虫虻与泥蜂", "en": "Robber fly vs sphecid wasp",
     "left": {"name": "Asilidae", "rank": "family", "order": "Diptera"},
     "right": {"name": "Sphecidae", "rank": "family", "order": "Hymenoptera"}},
    {"id": "beefly_vs_bumblebee", "zh": "蜂虻与熊蜂", "en": "Bee fly vs bumble bee",
     "left": {"name": "Bombyliidae", "rank": "family", "order": "Diptera"},
     "right": {"name": "Bombus", "rank": "genus", "order": "Hymenoptera"}},
]

