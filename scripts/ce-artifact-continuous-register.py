"""Generate a complete immutable Git occurrence register (stdlib only)."""
import argparse
import json
import subprocess
from pathlib import Path

def git(*args):
    return subprocess.check_output(["git", *args])

def build(ref):
    commit = git("rev-parse", "--verify", ref + "^{commit}").decode().strip()
    tree = git("rev-parse", commit + "^{tree}").decode().strip()
    rows = []
    for record in git("ls-tree", "-r", "-t", "-l", "-z", commit).split(b"\0"):
        if not record:
            continue
        metadata, path = record.split(b"\t", 1)
        mode, kind, oid, size = metadata.decode("ascii").split()
        rows.append({"path": path.decode("utf-8", "surrogateescape"), "mode": mode,
                     "type": kind, "oid": oid, "size": None if size == "-" else int(size)})
    rows.sort(key=lambda row: row["path"])
    if len({row["path"] for row in rows}) != len(rows):
        raise ValueError("duplicate path")
    return {"protocol": "CE.ARTIFACT.CONTINUOUS_SNAPSHOT.v1", "version": "1.0.0",
            "commit": commit, "tree": tree, "count": len(rows), "rows": rows}

def reconcile(before, after):
    a = {r["path"]: r for r in before["rows"]}
    b = {r["path"]: r for r in after["rows"]}
    added = sorted(b.keys() - a.keys())
    removed = sorted(a.keys() - b.keys())
    modified = sorted(k for k in a.keys() & b.keys() if a[k] != b[k])
    if len(a) + len(added) - len(removed) != len(b):
        raise ValueError("count mismatch")
    return {"added": added, "removed": removed, "modified": modified,
            "unchanged": len(b) - len(added) - len(modified)}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ref", default="HEAD")
    parser.add_argument("--before")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    result = build(args.ref)
    if args.before:
        result["delta"] = reconcile(build(args.before), result)
    Path(args.output).write_text(json.dumps(result, sort_keys=True, ensure_ascii=True) + "\n", encoding="utf-8")
    print("Registered", result["count"], "Git occurrences at", result["commit"])

if __name__ == "__main__":
    main()
