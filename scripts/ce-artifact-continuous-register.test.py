import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("snapshot", Path(__file__).with_name("ce-artifact-continuous-register.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class RegisterTests(unittest.TestCase):
    def test_real_tree(self):
        a = m.build("HEAD")
        self.assertEqual(a, m.build("HEAD"))
        self.assertEqual(a["count"], len(a["rows"]))
        self.assertIn("package.json", {r["path"] for r in a["rows"]})
    def test_delta(self):
        a = {"rows": [{"path":"a","oid":"1"},{"path":"b","oid":"2"}]}
        b = {"rows": [{"path":"a","oid":"3"},{"path":"c","oid":"4"}]}
        self.assertEqual(m.reconcile(a,b), {"added":["c"],"removed":["b"],"modified":["a"],"unchanged":0})
    def test_no_change(self):
        a = m.build("HEAD")
        self.assertEqual(m.reconcile(a,a)["unchanged"], a["count"])

if __name__ == "__main__":
    unittest.main()
