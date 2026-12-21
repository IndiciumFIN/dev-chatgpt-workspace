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

ASSESSMENT = "registers/governance/artifact-assessment-20261221.v1.json"
DECISIONS = "registers/governance/artifact-decision-destination.v1.json"


def project(assessment):
    rows = assessment["rows"]
    if not rows or len({r["path"] for r in rows}) != len(rows):
        raise ValueError("empty or duplicate assessment paths")
    if assessment["counts"]["quarantine_verified"] != len(rows):
        raise ValueError("assessment count mismatch")
    if any(r["evidence_commit"] != assessment["evidence_commit"] or
           r["decision"] != "STAGED_PENDING_REVIEW" for r in rows):
        raise ValueError("inconsistent evidence or unsupported decision lifecycle")
    return {
        "protocol": "CE.ARTIFACT.DECISION.v1", "version": "1.0.0",
        "assessment_ref": ASSESSMENT, "evidence_commit": assessment["evidence_commit"],
        "rows": [[r["path"], r["oid"], r["decision"], r["destination"],
                  r["post_validation"]] for r in rows],
        "columns": ["path", "oid", "decision", "candidate_destination", "post_validation"],
        "terminal_decisions": 0,
    }


def check_projection(assessment, decisions, tracked):
    if project(assessment) != decisions:
        raise ValueError("decision register differs from assessment projection")
    absent = 0
    for row in assessment["rows"]:
        path = row["path"]
        if path not in tracked and row["baseline_occurrence"] is False:
            absent += 1
        elif tracked.get(path) != row["oid"]:
            raise ValueError("missing baseline or changed decision object: " + path)
    return {"rows": len(decisions["rows"]), "absent_candidates": absent,
            "matched": len(decisions["rows"]) - absent}


if __name__ == "__main__":
    with open(sys.argv[1],encoding="utf-8") as f:
        snapshot = json.load(f)
        result = verify(snapshot,sys.argv[2])
        commit = result["commit"]
        assessment = json.loads(git("show", commit + ":" + ASSESSMENT))
        decisions = json.loads(git("show", commit + ":" + DECISIONS))
        result["projection"] = check_projection(
            assessment, decisions, {r["path"]: r["oid"] for r in snapshot["rows"]})
        result["register_identity_pairs_checked"] = verify_register_identities(sys.argv[2])
        print(json.dumps(result,sort_keys=True))
