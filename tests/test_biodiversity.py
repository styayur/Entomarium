import unittest
from pipeline import biodiversity as bio


class SourceAdmission(unittest.TestCase):
    def test_independent_media_and_record_rights(self):
        def screen(license, record=bio.CC0):
            return bio.candidate("USNM", "https://example.org/item", "https://example.org/photo",
                                 license, "Museum", record)["decision"]
        self.assertEqual(screen("Usage Conditions Apply"), "hold")
        self.assertEqual(screen(bio.CC0, "https://creativecommons.org/licenses/by-nc/4.0/"), "hold")
        self.assertEqual(screen("https://creativecommons.org/licenses/by-sa/4.0"), "hold")
        self.assertEqual(screen(bio.BY.rstrip("/")), "review")
        self.assertEqual(screen(bio.CC0+"legalcode"), "review")
