import sys, json
sys.path.insert(0, "docs/audit")
from _harness import get, result

S = "gbif"
B = "https://api.gbif.org/v1"

# The backbone usageKey for insect class Insecta is documented as 216; verify explicitly.
p = get(S, "species_key_216", f"{B}/species/216", params={})
print("key 216:", p["http_status"], "| rank", result(p, "rank"), "| name", result(p, "canonicalName"),
      "| kingdom", result(p, "kingdom"), "| phylum", result(p, "phylum"),
      "| nubKey", result(p, "nubKey"), "| datasetKey", result(p, "datasetKey"),
      "| taxonomicStatus", result(p, "taxonomicStatus"))
print("   numberSynonyms:", result(p, "numberSynonyms"), "numDescendants:", result(p, "numDescendants"))

# Compare the homonyms we accidentally used
for k in ("100039524", "100046684"):
    q = get(S, f"species_key_{k}", f"{B}/species/{k}", params={})
    print(f"key {k}:", q["http_status"], "|", result(q, "scientificName"), "| rank", result(q, "rank"),
          "| datasetKey", result(q, "datasetKey"), "| status", result(q, "taxonomicStatus"),
          "| kingdom", result(q, "kingdom"), "| parent", result(q, "parentKey"))

# Does taxonKey filtering actually work? Use a small well-known taxon and check returned rows.
c = get(S, "occ_coleoptera_key_check", f"{B}/occurrence/search",
        params={"taxonKey": "1115", "limit": "3"})
print("taxonKey=1115 (Coleoptera?) count:", c["http_status"], result(c, "count"))
for o in (result(c, "results") or [])[:3]:
    print("   order", o.get("order"), "| family", o.get("family"), "| basis", o.get("basisOfRecord"),
          "| media", len(o.get("media") or []))

# What is usageKey 1115?
w = get(S, "species_key_1115", f"{B}/species/1115", params={})
print("1115 =", result(w, "canonicalName"), result(w, "rank"), "parent:", result(w, "parentKey"))
