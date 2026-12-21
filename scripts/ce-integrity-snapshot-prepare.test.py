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
import os
import tempfile
import subprocess

class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.old=os.getcwd()
        os.chdir(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)
        self.addCleanup(os.chdir,self.old)
        self.git("init","-b","main")
        self.git("config","user.email","test@example.invalid")
        self.git("config","user.name","Test")
        self.root=self.commit("source.txt","root")
    def git(self,*args):
        return subprocess.check_output(["git",*args],text=True).strip()
    def commit(self,path,value):
        p=Path(path)
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(value)
        self.git("add",path)
        self.git("commit","-m",value)
        return self.git("rev-parse","HEAD")
    def test_snapshot_chain(self):
        self.commit(mod.SNAPSHOT,"one")
        self.commit(mod.SNAPSHOT,"two")
        self.assertEqual(mod.source("HEAD"),self.root)
        self.assertEqual(mod.prepare("HEAD"),mod.prepare(self.root))
    def test_substantive_change(self):
        self.commit(mod.SNAPSHOT,"one")
        latest=self.commit("source.txt","new")
        self.assertEqual(mod.source("HEAD"),latest)
    def test_merge_is_preserved(self):
        self.git("checkout","-b","candidate")
        self.commit(mod.SNAPSHOT,"candidate")
        self.git("checkout","main")
        self.git("merge","--no-ff","candidate","-m","merge")
        self.assertEqual(mod.source("HEAD"),self.git("rev-parse","HEAD"))

if __name__=="__main__": unittest.main()
