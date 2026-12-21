"""Fail closed when the persisted snapshot differs from the canonical candidate."""
import argparse
import importlib.util
import json
from pathlib import Path
import subprocess

spec=importlib.util.spec_from_file_location("prepare",Path(__file__).with_name("ce-integrity-snapshot-prepare.py"))
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

def evaluate(ref):
    expected=json.loads(mod.prepare(ref))
    result={"source_commit":expected["commit"],"status":"STALE"}
    try:
        actual=json.loads(subprocess.check_output(["git","show",ref+":"+mod.SNAPSHOT],stderr=subprocess.DEVNULL))
    except (subprocess.CalledProcessError,ValueError):
        return dict(result,reason="MISSING_OR_INVALID")
    if actual==expected:
        return dict(result,status="PASS",reason="EXACT")
    return dict(result,reason="CONTENT_MISMATCH")

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--ref",default="HEAD")
    args=p.parse_args()
    result=evaluate(args.ref)
    print(json.dumps(result,sort_keys=True))
    raise SystemExit(0 if result["status"]=="PASS" else 1)
