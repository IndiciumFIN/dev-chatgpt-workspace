import importlib.util
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("publisher",Path(__file__).with_name("ce-integrity-snapshot-publish.py"))
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class PublicationTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        old=os.getcwd()
        os.chdir(tmp.name)
        self.addCleanup(os.chdir,old)
        self.git("init","-b","main")
        self.git("config","user.name","Test")
        self.git("config","user.email","test@example.invalid")
        Path("source.txt").write_text("source")
        self.git("add",".")
        self.git("commit","-m","initial")
        self.git("branch","candidate")
        self.ref="refs/heads/candidate"
        self.head=self.git("rev-parse",self.ref)
    def git(self,*args):
        return subprocess.check_output(["git",*args],text=True).strip()
    def test_dry_run(self):
        self.assertEqual(mod.publish(self.ref,self.head),"CANDIDATE_READY")
        self.assertEqual(self.git("rev-parse",self.ref),self.head)
    def test_stale(self):
        with self.assertRaises(ValueError): mod.publish(self.ref,"0"*40,True)
    def test_main(self):
        with self.assertRaises(ValueError): mod.publish("refs/heads/main",self.head,True)
    def test_checked_out(self):
        self.git("checkout","candidate")
        with self.assertRaises(ValueError): mod.publish(self.ref,self.head,True)
    def test_detached_idempotent(self):
        self.git("checkout","--detach")
        new=mod.publish(self.ref,self.head,True)
        self.assertEqual(self.git("rev-parse",self.ref),new)
        self.assertEqual(self.git("diff","--name-only",self.head,new),mod.prepare.SNAPSHOT)
        self.assertEqual(mod.publish(self.ref,new,True),"NO_CHANGE")
        self.assertEqual(self.git("rev-parse","main"),self.head)
    def test_stale_after_publication(self):
        mod.publish(self.ref,self.head,True)
        with self.assertRaises(ValueError): mod.publish(self.ref,self.head,True)

    def test_linked_worktree(self):
        self.git("worktree","add","linked","candidate")
        with self.assertRaises(ValueError):
            mod.publish(self.ref,self.head,True)
        self.assertEqual(self.git("rev-parse",self.ref),self.head)

    def test_concurrent_cas(self):
        from concurrent.futures import ThreadPoolExecutor
        from threading import Barrier
        from unittest.mock import patch
        barrier=Barrier(2)
        original=mod.git
        def synchronized(*args,**kwargs):
            if args[0]=="update-ref":
                barrier.wait(timeout=15)
            return original(*args,**kwargs)
        def attempt():
            try:
                return mod.publish(self.ref,self.head,True)
            except subprocess.CalledProcessError:
                return "CAS_REJECTED"
        with patch.object(mod,"git",side_effect=synchronized):
            with ThreadPoolExecutor(max_workers=2) as pool:
                results=list(pool.map(lambda _:attempt(),range(2)))
        self.assertEqual(results.count("CAS_REJECTED"),1)
        winner=next(r for r in results if r!="CAS_REJECTED")
        self.assertEqual(self.git("rev-parse",self.ref),winner)
        self.assertEqual(self.git("rev-parse","main"),self.head)
        self.assertEqual(mod.publish(self.ref,winner,True),"NO_CHANGE")

if __name__=="__main__": unittest.main()
