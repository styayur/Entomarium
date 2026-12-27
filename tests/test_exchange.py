"""Mutate isolated files and verify the distributed, standard-library reader rejects them."""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile
import unittest

from pipeline.exchange import verify_exchange, exports, load_tables

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "app/public"


class Exchange(unittest.TestCase):
    def test_order_and_bytes(self):
        inventory = json.loads((PUBLIC/"data/manifest.json").read_bytes())
        tables = load_tables(PUBLIC)
        index, files = exports(dict(reversed(list(tables.items()))), inventory["version"])
        self.assertEqual(index, inventory["api"])
        for name, content in files.items():
            self.assertEqual(content, (PUBLIC/index["path"]/name).read_bytes())

    def test_offline_verifier_is_standalone(self):
        with tempfile.TemporaryDirectory() as d:
            fs = Path(d)
            for folder in ("api", "data"):
                shutil.copytree(PUBLIC/folder, fs/folder)
            for name in ("ATTRIBUTIONS.json","pipeline/__init__.py","pipeline/graph.py",
                         "pipeline/exchange.py","scripts/verify-open.py","examples/study.py"):
                (fs/name).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT/name, fs/name)
            call = [sys.executable, "-I", "-S", "-B", "scripts/verify-open.py"]
            subprocess.run(call, cwd=fs, check=True, capture_output=True)
            example = subprocess.check_output(call[:-1]+["examples/study.py"],cwd=fs)
            self.assertIn(b"spot.777984524.club", example)
            notices = json.loads((fs/"ATTRIBUTIONS.json").read_bytes())
            notices["images"][0]["credit_text"] = "changed"
            (fs/"ATTRIBUTIONS.json").write_text(json.dumps(notices))
            bad = subprocess.run(call, cwd=fs, capture_output=True)
            self.assertNotEqual(bad.returncode, 0)
            self.assertIn(b'credit mismatch', bad.stderr)

    def test_mixed_versions_and_stale_bytes_fail(self):
        with tempfile.TemporaryDirectory() as d:
            fs = Path(d)
            for folder in ("api", "data"):
                shutil.copytree(PUBLIC/folder, fs/folder)
            for file in ("api/v1/edges.csv","api/v1/nodes.jsonl","api/v1/licenses.json",
                         "api/v1/graph.json","data/atlas.json"):
                p = fs/file
                good = p.read_bytes()
                p.write_bytes(good+b" ")
                with self.assertRaises(ValueError, msg=file):
                    verify_exchange(fs)
                p.write_bytes(good)
            manifest = fs/"data/manifest.json"
            obj = json.loads(manifest.read_bytes())
            obj["version"] = "0.5.0"
            manifest.write_text(json.dumps(obj))
            with self.assertRaises(ValueError):
                verify_exchange(fs)
