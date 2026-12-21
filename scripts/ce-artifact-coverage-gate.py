"""Independently verify snapshot identity against the committed Git tree."""
import argparse
import json
import subprocess
from pathlib import Path

def verify(snapshot, ref):
    commit = subprocess.check_output(["git", "rev-parse", "--verify", ref + "^{commit}"]).decode().strip()
    tree = subprocess.check_output(["git", "rev-parse", commit + "^{tree}"]).decode().strip()
    if snapshot.get("commit") != commit or snapshot.get("tree") != tree:
        raise ValueError("snapshot source mismatch")
    expected = {}
    for line in subprocess.check_output(["git", "ls-tree", "-r", "-t", "-z", commit]).split(b"\0"):
        if line:
            meta, path = line.split(b"\t", 1)
            expected[path.decode("utf-8", "surrogateescape")] = tuple(meta.decode("ascii").split())
    actual = {}
    for row in snapshot["rows"]:
        path = row["path"]
        if path in actual:
            raise ValueError("duplicate path: " + repr(path))
        actual[path] = (row["mode"], row["type"], row["oid"])
    if snapshot["count"] != len(actual) or actual != expected:
        raise ValueError("coverage mismatch: missing=%d extra=%d changed=%d" % (
            len(expected.keys()-actual.keys()), len(actual.keys()-expected.keys()),
            sum(actual[k] != expected[k] for k in actual.keys() & expected.keys())))
    return len(expected)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--ref", default="HEAD")
    parser.add_argument("--snapshot", required=True)
    args = parser.parse_args()
    print("Verified occurrences:", verify(json.loads(Path(args.snapshot).read_text(encoding="utf-8")), args.ref))
