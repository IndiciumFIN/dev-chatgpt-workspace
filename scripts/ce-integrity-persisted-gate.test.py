import importlib.util
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
spec=importlib.util.spec_from_file_location("freshness",Path(__file__).with_name("ce-integrity-persisted-gate.py"))
gate=importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)
class Tests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        old=os.getcwd()
        os.chdir(tmp.name)
        self.addCleanup(os.chdir,old)
        self.git("init","-b","main")
        self.git("config","user.name","Test")
        self.git("config","user.email","test@example.invalid")
        self.commit("source.txt","initial")
    def git(self,*args):
        return subprocess.check_output(["git",*args],text=True).strip()
    def commit(self,path,value):
        p=Path(path)
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(value)
        self.git("add",path)
        self.git("commit","-m","test")
    def test_missing(self):
        self.assertEqual(gate.evaluate("HEAD")["status"],"STALE")
    def test_exact_then_stale(self):
        self.commit(gate.mod.SNAPSHOT,gate.mod.prepare("HEAD"))
        self.assertEqual(gate.evaluate("HEAD")["status"],"PASS")
        self.commit("source.txt","changed")
        self.assertEqual(gate.evaluate("HEAD")["status"],"STALE")
    def test_tampered(self):
        self.commit(gate.mod.SNAPSHOT,"{}")
        self.assertEqual(gate.evaluate("HEAD")["status"],"STALE")
if __name__=="__main__": unittest.main()
