"""Generate open-data notice artifacts from the release media corpus.

Writes: ATTRIBUTIONS.json (per-image credit), THIRD-PARTY-NOTICES.md,
DATA-SOURCES.md. Collection photo credits come from media.json and the intake
records. Observation credits come from geography.json. Check software licence
summaries against app/package-lock.json when dependencies change.

Run: python -m scripts.gen-notices   (or)  python scripts/gen-notices.py
"""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "app" / "public" / "data" / "media.json"
MANIFEST = ROOT / "data" / "manifests" / "dataset.manifest.json"


def main() -> int:
    if not MEDIA.exists():
        print("release media.json not found; run pipeline.build first")
        return 2
    media = json.loads(MEDIA.read_text(encoding="utf-8"))
    man = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}

    evidence = {str(p["photo"]): p for p in map(json.loads,
        (ROOT / "data/intake/photos.jsonl").read_bytes().splitlines())}
    attributions = []
    for m in media:
        attributions.append({
            "media_id": m["media_id"],
            "type": "Image",
            "work": m["species"] or m["order"],
            "creator": m["attribution"].get("creator") or m["attribution"].get("credit_text"),
            "credit_text": m["attribution"].get("credit_text"),
            "source": "iNaturalist",
            "source_record_id": m["source_record_id"],
            "observation_license": m["observation_license"],
            "observer": evidence[m["source_photo_id"]]["observer"],
            "source_page_url": m["source_page_url"],
            "original_url": m["source_original_url"],
            "license": f'{m["license"]["name"]} {m["license"]["version"]}'.strip(),
            "license_code": m["license"]["code"],
            "photo_id": m["source_photo_id"],
            "license_url": m["license"].get("url"),
            "download_url": m["source_download_url"],
            "sha256_download": m["integrity"]["sha256_original"],
            "full_sha256": m["files"]["full_sha256"],
            "thumb_sha256": m["files"]["thumb_sha256"],
            "changes": m["processing_log"],
            "verified_at": m["license"]["verified_at"],
            "attribution_required": m["attribution"].get("required", True),
        })
    (ROOT / "ATTRIBUTIONS.json").write_text(
        json.dumps({"project": "Entomarium", "version": man.get("version", "0.1.0"),
                    "generated_at": man.get("generated_at"), "images": attributions},
                   ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")

    by_license: dict[str, int] = {}
    for a in attributions:
        by_license[a["license_code"]] = by_license.get(a["license_code"], 0) + 1

    catalogue = json.loads((ROOT / "data/taxonomy/col-source.json").read_bytes())
    external = ["## Taxonomic names", "", catalogue["citation"], "",
                "[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). " + catalogue["changes"],
                "Retrieved via GBIF and ChecklistBank. Third-party names and links retain their original terms.", ""]
    external.extend(["## Anatomy ontologies", "",
        "[AISM, 2026-02-14](https://github.com/insect-morphology/aism) · Giulio Montanaro, István Mikó, Jennifer C. Girón, Luis A. González Montaña, Sergei Tarasov.",
        "[COLAO, 2024-06-21](https://github.com/insect-morphology/colao) · Aaron Smith, Giulio Montanaro, Jennifer C. Girón, Ryan Lumen, Sergei Tarasov.",
        "Both ontology subsets retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected English labels, definitions and identifiers with editorial Chinese summaries. Source versions and OBO digests are in atlas.json.", ""])
    plates = json.loads((ROOT/'data/morphology/plates.json').read_bytes())
    external.extend(['## Wikimedia Commons teaching plates', '',
        'Author labels with Catalogue of Life name alignment. These plates contribute no research-grade observations.',
        'Full frames converted to WebP. The viewer shows selectable details. Source and output digests are in `data/morphology/plates.json`.', ''])
    for p in plates:
        external.append(f"- [{p['title']}]({p['url']}) · {p['creator']} · [CC BY 4.0]({p['license']}) · {p['changes']}"
                        + (' · flagged as from iNaturalist' if p['crossPostFlag'] else ''))
    external.extend(['', '## Natural History Museum, London · preserved specimens', '',
                     'Occurrence metadata via GBIF under CC0. The six images retain CC BY 4.0.',
                     'Catalogue numbers identify four specimens. Museum IDs are teaching references only.',
                     'Digests, rights and reported matching issues are in `data/morphology/museum.json`.', ''])
    for p in json.loads((ROOT/'data/morphology/museum.json').read_bytes()):
        external.append(f"- [{p['catalogNumber']}]({p['url']}) · [{p['view']}]({p['original']}) · "
                        f"{p['creator']} · [CC BY 4.0]({p['license']}) · {p['changes']}")
    external.append('')
    geo=json.loads((ROOT/"app/public/data/geography.json").read_bytes())
    external.extend(["## Ecological evidence","",
        "The project supplies original bilingual descriptions (CC BY 4.0). Literature is cited only.",
        "Source titles, links, scope and sections are in ecology.json. No external publication is relicensed.",
        "Each observation in geography.json retains its own licence and observer credit.",
        "The project filtered records and reduced precision to month and continent. No coordinates are included.",""])
    tp = [
        "# Third-Party Notices",
        "",
        "Entomarium is an independent, original project. It contains **no assets from any third-party",
        "game** (including the work that inspired its concept). Photos from iNaturalist, Wikimedia",
        "Commons and the Natural History Museum retain their individual licences and attribution requirements.",
        "",
        "## Optional local representation search",
        "",
        "ONNX Runtime Web 1.31.1 is distributed under the MIT license. Copyright (c) Microsoft Corporation.",
        "See [the license and bundled third-party notices](app/public/onnx-notices.txt).",
        "The executable, worker and WebAssembly runtime contain no model weights.",
        "The optional 384-component gallery index uses [DINOv2 Small](https://huggingface.co/facebook/dinov2-small)",
        "and the [pinned external ONNX conversion](https://huggingface.co/Xenova/dinov2-small/tree/c2bb04a51fab207c420665f1946016107bffc701).",
        "Each row corresponds to the identically positioned media key in data/morphology/visual-index.json.",
        "Preserve individual source credits in ATTRIBUTIONS.json. No separate weight license is",
        "asserted for the conversion. Weights are not redistributed by Entomarium.",
        "",
        *external,
        "## iNaturalist collection photographs",
        "",
        f"- Collection images excluding supplementary plates: **{len(attributions)}**",
        f"- License distribution: " + ", ".join(f"{k}: {v}" for k, v in sorted(by_license.items())),
        "- Every image's creator, source record, original URL, download URL and rendition digests are listed in `ATTRIBUTIONS.json`.",
        "- For CC BY 4.0 photos, preserve the credits, licence links and processing notes. CC0 1.0 photos also have source records.",
        "- Derived WebP files preserve the full frame (no cropping of diagnostic structures).",
        "",
        "## Fonts",
        "",
        "System fonts only (Segoe UI / system-ui sans, Georgia / Songti serif). No bundled webfonts.",
        "",
        "## Software dependencies",
        "",
        "Vite and Vitest use the MIT licence. TypeScript and Playwright use Apache-2.0.",
        "In the source repository, `app/package-lock.json` lists package versions and licences.",
        "The Python pipeline uses Requests, imagecodecs, NumPy and jsonschema (`requirements.txt`).",
        "Entomarium source code is licensed under the GNU AGPL v3. Each dependency retains its own licence.",
        "",
    ]
    tp.extend(["## Observation credits",""])
    for row in geo["observations"]:
        license_info=geo["licenses"][row["license"]]
        tp.append(f"- [iNaturalist {row['observation']}]({row['source']}) · @{row['observer']} · [{license_info['name']}]({license_info['url']})")
    tp.append("")
    (ROOT / "THIRD-PARTY-NOTICES.md").write_text("\n".join(tp), encoding="utf-8", newline="\n")

    ds = [
        "# Data Sources",
        "",
        "## Primary release source",
        "- **iNaturalist** — research-grade observations, filtered to photo-level CC0 / CC-BY, with per-photo",
        "  license re-verification, SHA256 integrity, perceptual-hash dedup and full ranked lineage.",
        f"  Release build: {man.get('generated_at','n/a')} · v{man.get('version','0.1.0')}.",
        "",
        *external,
        "## How compliance is enforced",
        "1. Server coarse filter `photo_license=cc0,cc-by` (does not replace client check).",
        "2. Client verifies each photo's own `license_code` ∈ {cc0, cc-by}; anything else is dropped.",
        "3. License, author, source URL, retrieval time and SHA256 recorded per image (schema-enforced).",
        "4. Build gate rejects any release record with a non-allow-listed license or missing provenance.",
        "",
        "## Sources assessed in v0.1 before the crosswalk",
        "Registered with measured/estimated tiering in `docs/audit/`. Reasons vary: name-only backbones",
        "(GBIF, Catalogue of Life, ITIS), no redistributable images (GBIF occurrences), key-required",
        "(Smithsonian bulk), share-alike or NC/ND terms, or access restrictions (AntWeb/Plazi).",
        "",
    ]
    (ROOT / "DATA-SOURCES.md").write_text("\n".join(ds), encoding="utf-8", newline="\n")

    print(f"wrote ATTRIBUTIONS.json ({len(attributions)} images), THIRD-PARTY-NOTICES.md, DATA-SOURCES.md")
    print("license distribution:", by_license)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
