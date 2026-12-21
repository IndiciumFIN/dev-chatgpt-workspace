"""Initial integrity kernel: verify exact tracked tree against a generated snapshot."""
import json
import subprocess
import sys

def git(*args):
    return subprocess.check_output(["git", *args])

def verify(snapshot, ref):
    commit = git("rev-parse", ref+"^{commit}").decode().strip()
    tree = git("rev-parse", commit+"^{tree}").decode().strip()
    expected = {}
    for record in git("ls-tree","-r","-t","-z",commit).split(b"\0"):
        if not record:
            continue
        meta, path = record.split(b"\t",1)
        mode, kind, oid = meta.decode().split()
        expected[path.decode("utf-8")] = (mode,kind,oid)
    rows = snapshot["rows"]
    actual = {r["path"]:(r["mode"],r["type"],r["oid"]) for r in rows}
    if snapshot["commit"] != commit or snapshot["tree"] != tree:
        raise ValueError("snapshot identity mismatch")
    if len(actual) != len(rows) or snapshot["count"] != len(rows) or actual != expected:
        raise ValueError("physical reconciliation failed")
    return {"commit":commit,"tree":tree,"entries":len(actual),"physical":"PASS","semantic":"NOT_EVALUATED","persistent_publication":"NOT_EVALUATED"}

if __name__ == "__main__":
    with open(sys.argv[1],encoding="utf-8") as f:
        print(json.dumps(verify(json.load(f),sys.argv[2]),sort_keys=True))
