"""Prepare a deterministic persisted snapshot; never push or approve changes."""
import argparse
import json
from pathlib import Path
import subprocess
import importlib.util

def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(filename))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

inventory = load("inventory", "ce-artifact-continuous-register.py")
kernel = load("kernel", "ce-integrity-kernel.py")
SNAPSHOT = "registers/governance/artifact-current-snapshot.v1.json"

def source(ref):
    head = subprocess.check_output(["git","rev-parse",ref+"^{commit}"],text=True).strip()
    while True:
        parent = subprocess.run(["git","rev-parse",head+"^"],capture_output=True,text=True)
        if parent.returncode:
            return head
        paths = subprocess.check_output(["git","diff","--name-only","-z",parent.stdout.strip(),head]).split(b"\0")
        if set(filter(None,paths)) != {SNAPSHOT.encode()}:
            return head
        head = parent.stdout.strip()

def prepare(ref):
    commit = source(ref)
    snapshot = inventory.build(commit)
    kernel.verify(snapshot,commit)
    return json.dumps(snapshot,sort_keys=True,ensure_ascii=True,indent=2)+"\n"

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--ref",default="HEAD")
    p.add_argument("--output",required=True)
    args=p.parse_args()
    Path(args.output).write_text(prepare(args.ref),encoding="utf-8")
