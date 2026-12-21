import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
D = ROOT / "registers/governance"
def load(name):
    return json.loads((D / name).read_text(encoding="utf-8"))
def validate(b, a, d, p):
    def require(ok, msg):
        if not ok: raise ValueError(msg)
    baseline = {r[0]: r for r in b["rows"]}
    require(len(baseline)==len(b["rows"]), "duplicate baseline path")
    rows = {r["path"]: r for r in a["rows"]}
    require(len(rows)==len(a["rows"]), "duplicate assessment path")
    require(a["baseline_commit"]==b["baseline_commit"], "baseline mismatch")
    require(d["evidence_commit"]==a["evidence_commit"]==p["evidence_commit"], "evidence mismatch")
    require(len(d["rows"])==len(p["rows"])==len(rows), "coverage mismatch")
    require(len({r[0] for r in d["rows"]})==len(rows)==len({r[0] for r in p["rows"]}), "duplicate downstream path")
    for path, oid, decision, destination, state in d["rows"]:
        r=rows[path]
        require((oid,decision,destination,state)==(r["oid"],r["decision"],r["destination"],r["post_validation"]), "decision drift")
        require(r["baseline_occurrence"]==(path in baseline and baseline[path][3]==oid), "baseline occurrence drift")
        require(r["semantic"]=="PENDING" and decision=="STAGED_PENDING_REVIEW", "unsupported approval")
    for path, oid, state in p["rows"]:
        require(oid==rows[path]["oid"] and state=="PENDING_MAIN", "post-validation drift")
    require(p["verified"]==0 and p["main_integration_sha"] is None, "unsupported main approval")
    require(a["counts"]["quarantine_verified"]==len(rows), "count drift")
    require(a["counts"]["baseline_verified"]==sum(r["baseline_occurrence"] for r in rows.values()), "baseline count drift")
    require(a["counts"]["new_candidates"]==sum(not r["baseline_occurrence"] for r in rows.values()), "new candidate count drift")
    return len(rows)
if __name__ == "__main__":
    print("PASS artifact register cross-validation", validate(load("artifact-master-baseline-20261221.v1.json"),load("artifact-assessment-20261221.v1.json"),load("artifact-decision-destination.v1.json"),load("artifact-post-validation.v1.json")))
