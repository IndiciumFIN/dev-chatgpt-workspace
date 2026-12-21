"""Report persisted snapshot drift without hiding generated register changes."""
import argparse
import json
from pathlib import Path

GENERATED = {
    "registers/governance/artifact-current-snapshot.v1.json",
    "registers/governance/artifact-register-position.v1.json",
    "registers/governance/artifact-pr-position.v1.json",
    "registers/governance/artifact-version-register.v1.json",
    "registers/governance/artifact-commit-register.v1.json",
}

def compare(old, new):
    def index(snapshot):
        rows = snapshot["rows"]
        result = {r["path"]: (r["type"], r["mode"], r["oid"]) for r in rows}
        if len(result) != len(rows) or snapshot["count"] != len(rows):
            raise ValueError("invalid snapshot cardinality")
        return result
    a, b = index(old), index(new)
    changes = []
    for path in sorted(a.keys() | b.keys()):
        if a.get(path) == b.get(path):
            continue
        kind = "ADDED" if path not in a else "REMOVED" if path not in b else "MODIFIED"
        category = "GENERATED_REGISTER" if path in GENERATED else "SUBSTANTIVE"
        if path in a and path in b and a[path][0] == b[path][0] == "tree" and a[path][1] == b[path][1]:
            category = "DERIVED_TREE_HASH"
        changes.append({"path": path, "change": kind, "category": category})
    return {"protocol":"CE.ARTIFACT.FRESHNESS.v1", "version":"1.0.0",
            "persisted_commit":old["commit"], "observed_commit":new["commit"],
            "changes":changes, "counts":{k:sum(c["category"]==k for c in changes)
            for k in ("GENERATED_REGISTER","SUBSTANTIVE","DERIVED_TREE_HASH")},
            "status":"DRIFT" if changes else "EXACT"}

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--persisted", required=True)
    p.add_argument("--current", required=True)
    p.add_argument("--output", required=True)
    args = p.parse_args()
    result = compare(json.loads(Path(args.persisted).read_text()), json.loads(Path(args.current).read_text()))
    Path(args.output).write_text(json.dumps(result, sort_keys=True)+"\n")
    print("Freshness:", result["status"], result["counts"])
