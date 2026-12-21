import copy
import importlib.util
import unittest
from pathlib import Path

def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

generator = load("ce-artifact-continuous-register")
gate = load("ce-artifact-coverage-gate")

class CoverageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.snapshot = generator.build("HEAD")
    def test_exact(self):
        self.assertEqual(gate.verify(self.snapshot, "HEAD"), self.snapshot["count"])
    def test_missing(self):
        s = copy.deepcopy(self.snapshot)
        s["rows"].pop()
        s["count"] -= 1
        with self.assertRaises(ValueError):
            gate.verify(s, "HEAD")
    def test_duplicate(self):
        s = copy.deepcopy(self.snapshot)
        s["rows"].append(s["rows"][0])
        s["count"] += 1
        with self.assertRaises(ValueError):
            gate.verify(s, "HEAD")
    def test_wrong_oid(self):
        s = copy.deepcopy(self.snapshot)
        s["rows"][0]["oid"] = "0" * 40
        with self.assertRaises(ValueError):
            gate.verify(s, "HEAD")
    def test_wrong_commit(self):
        s = copy.deepcopy(self.snapshot)
        s["commit"] = "0" * 40
        with self.assertRaises(ValueError):
            gate.verify(s, "HEAD")

if __name__ == "__main__":
    unittest.main()
