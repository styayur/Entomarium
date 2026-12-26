import copy
import json
from unittest import TestCase
from pipeline.tree import validate_tree, build_tree
from pipeline.config import APP_ASSETS

def read(name):
    return json.loads((APP_ASSETS.parent / "data" / (name+".json")).read_bytes())

class TaxonomyTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.media=read("media")
        cls.tree=read("taxonomy")
    def setUp(self):
        self.data=copy.deepcopy(self.tree)
        self.nodes=self.data["nodes"]
        self.aligned=[x for x in self.nodes if x["status"]=="aligned"]
    def reject(self):
        with self.assertRaises(ValueError):
            validate_tree(self.data,self.media)
    def test_round_trip(self):
        self.assertEqual(self.tree,build_tree(read("taxa"),self.media))
        self.assertTrue(any(x['synonyms'] for x in self.nodes))
        self.assertEqual(sum(n["count"] for n in self.nodes if n["rank"]=="order"),len(self.media))
    def test_cycle(self):
        self.nodes[0]["parent"]=self.nodes[-1]["id"]
        self.reject()
    def test_orphan(self):
        self.nodes[-1]["parent"]="inat:666666666"
        self.reject()
    def test_duplicate_accepted_concept(self):
        self.aligned[1]["authority"]=self.aligned[0]["authority"]
        self.reject()
    def test_unverified_extra_synonym(self):
        self.aligned[0]["synonyms"].append("made up")
        self.reject()
    def test_missing_accepted_name(self):
        del self.aligned[0]["accepted"]
        self.reject()
    def test_missing_family_destination(self):
        family=self.data["families"][0]["left"]["family"]
        next(n for n in self.nodes if n["name"]==family)["name"]="absent"
        self.reject()
    def test_review_only_cannot_claim_synonym(self):
        next(x for x in self.nodes if x["status"]=="review")["synonyms"]=["unverified"]
        self.reject()
    def test_unreviewed_photo_swap(self):
        self.data["families"][0]["left"]["media_id"]=self.data["families"][0]["right"]["media_id"]
        self.reject()
    def test_empty_family_id_evidence(self):
        self.data["families"][0]["sources"]=[]
        self.reject()
    def test_claims_have_limits(self):
        self.data["families"][0]["limit"]["en"]=""
        self.reject()
    def test_amount_does_not_count_synonyms(self):
        unique={m["taxon_id"] for m in self.media if m["species"]}
        self.assertEqual(len(unique),sum(n["rank"]=="species" and n["count"]>0 for n in self.nodes))
        self.assertEqual(len(unique),read("manifest")["counts"]["species_taxa"])
    def test_original_licence(self):
        self.data["source"]["license"]="CC0"
        self.reject()
