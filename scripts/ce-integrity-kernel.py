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


def verify_register_identities(ref):
    """Check top-level snapshot_commit/snapshot_tree pairs in tracked governance JSON."""
    commit = git("rev-parse", ref+"^{commit}").decode().strip()
    checked = 0
    errors = []
    for path in git("ls-tree", "-r", "--name-only", "-z", commit, "--", "registers/governance").split(b"\0"):
        if not path.endswith(b".json"):
            continue
        name = path.decode("utf-8")
        try:
            obj = json.loads(git("show", commit+":"+name))
        except (ValueError, subprocess.CalledProcessError) as exc:
            errors.append(name+": invalid JSON or unreadable object")
            continue
        if not isinstance(obj, dict) or "snapshot_tree" not in obj:
            continue
        source = obj.get("snapshot_commit")
        if not isinstance(source, str) or len(source) != 40 or any(c not in "0123456789abcdef" for c in source):
            errors.append(name+": invalid snapshot_commit")
            continue
        try:
            actual = git("rev-parse", source+"^{tree}").decode().strip()
        except subprocess.CalledProcessError:
            errors.append(name+": unresolved snapshot_commit")
            continue
        if obj["snapshot_tree"] != actual:
            errors.append(name+": snapshot_tree mismatch")
        checked += 1
    if errors:
        raise ValueError("\n".join(errors))
    return checked

if __name__ == "__main__":
    with open(sys.argv[1],encoding="utf-8") as f:
        result = verify(json.load(f),sys.argv[2])
        result["register_identity_pairs_checked"] = verify_register_identities(sys.argv[2])
        print(json.dumps(result,sort_keys=True))
