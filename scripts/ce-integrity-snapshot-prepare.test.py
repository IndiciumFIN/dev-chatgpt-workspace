import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("prepare",Path(__file__).with_name("ce-integrity-snapshot-prepare.py"))
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
class Tests(unittest.TestCase):
    def test_deterministic(self):
        self.assertEqual(mod.prepare("HEAD"),mod.prepare("HEAD"))
    def test_wrong_identity(self):
        snapshot=mod.inventory.build("HEAD")
        snapshot["commit"]="invalid"
        with self.assertRaises(ValueError): mod.kernel.verify(snapshot,"HEAD")
    def test_missing_entry(self):
        snapshot=mod.inventory.build("HEAD")
        snapshot["rows"].pop()
        snapshot["count"]-=1
        with self.assertRaises(ValueError): mod.kernel.verify(snapshot,"HEAD")
if __name__=="__main__": unittest.main()
