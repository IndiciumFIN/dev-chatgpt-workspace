import importlib.util
from pathlib import Path
import os
import subprocess
import tempfile
import unittest
import json

spec = importlib.util.spec_from_file_location("kernel", Path(__file__).with_name("ce-integrity-kernel.py"))
kernel = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kernel)

class IdentityTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        old = os.getcwd()
        os.chdir(tmp.name)
        self.addCleanup(os.chdir, old)
        self.git("init", "-b", "main")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.invalid")
        self.git("commit", "--allow-empty", "-m", "source")
        self.source = self.git("rev-parse", "HEAD")
        self.tree = self.git("rev-parse", "HEAD^{tree}")
    def git(self, *args):
        return subprocess.check_output(["git", *args], text=True).strip()
    def register(self, obj):
        p = Path("registers/governance/test.json")
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(obj))
        self.git("add", str(p))
        self.git("commit", "-m", "register")
    def test_valid(self):
        self.register({"snapshot_commit": self.source, "snapshot_tree": self.tree})
        self.assertEqual(kernel.verify_register_identities("HEAD"), 1)
    def test_commit_as_tree(self):
        self.register({"snapshot_commit": self.source, "snapshot_tree": self.source})
        with self.assertRaisesRegex(ValueError, "snapshot_tree mismatch"):
            kernel.verify_register_identities("HEAD")
    def test_missing_commit(self):
        self.register({"snapshot_tree": self.tree})
        with self.assertRaisesRegex(ValueError, "invalid snapshot_commit"):
            kernel.verify_register_identities("HEAD")

    def test_multiple_errors(self):
        self.register({"snapshot_commit": self.source, "snapshot_tree": self.source})
        p = Path("registers/governance/second.json")
        p.write_text(json.dumps({"snapshot_tree": self.tree}))
        self.git("add", str(p))
        self.git("commit", "-m", "second")
        with self.assertRaises(ValueError) as ctx:
            kernel.verify_register_identities("HEAD")
        self.assertIn("test.json: snapshot_tree mismatch", str(ctx.exception))
        self.assertIn("second.json: invalid snapshot_commit", str(ctx.exception))

if __name__ == "__main__":
    unittest.main()
