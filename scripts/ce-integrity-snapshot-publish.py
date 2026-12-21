"""Prepare a snapshot publication commit with compare-and-swap; no remote push."""
import argparse
import importlib.util
from pathlib import Path
import subprocess

spec=importlib.util.spec_from_file_location("prepare",Path(__file__).with_name("ce-integrity-snapshot-prepare.py"))
prepare=importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)

def git(*args, data=None, env=None):
    return subprocess.check_output(["git",*args],input=data,env=env).strip()

def publish(ref, expected, apply=False):
    import os
    import tempfile
    if not ref.startswith("refs/heads/") or ref=="refs/heads/main":
        raise ValueError("only candidate branch refs allowed")
    if git("rev-parse",ref).decode()!=expected:
        raise ValueError("stale candidate reference")
    content=prepare.prepare(expected).encode()
    try:
        previous=subprocess.check_output(["git","show",expected+":"+prepare.SNAPSHOT],stderr=subprocess.DEVNULL)
    except subprocess.CalledProcessError:
        previous=None
    if previous==content:
        return "NO_CHANGE"
    if not apply:
        return "CANDIDATE_READY"
    if any(line == "branch "+ref for line in git("worktree","list","--porcelain").decode().splitlines()):
        raise ValueError("ref is checked out")
    with tempfile.TemporaryDirectory() as tmp:
        env=dict(os.environ,GIT_INDEX_FILE=str(Path(tmp)/"index"))
        git("read-tree",expected,env=env)
        blob=git("hash-object","-w","--stdin",data=content).decode()
        git("update-index","--add","--cacheinfo","100644",blob,prepare.SNAPSHOT,env=env)
        tree=git("write-tree",env=env).decode()
        commit=git("commit-tree",tree,"-p",expected,"-m","chore: reconcile integrity snapshot").decode()
        git("update-ref",ref,commit,expected)
    return commit

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--ref",required=True)
    p.add_argument("--expected",required=True)
    p.add_argument("--apply",action="store_true")
    args=p.parse_args()
    print(publish(args.ref,args.expected,args.apply))
