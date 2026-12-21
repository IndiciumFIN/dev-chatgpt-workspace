"""Validate branch policy contract and PR context; never authorize merge."""
import argparse
import json
from pathlib import Path

REQUIRED = ("temporary_branch_requires_pr", "main_register_required_before_integration",
            "regression_review_required", "exact_diff_required", "postmerge_verification_required",
            "delete_only_after_verified_integration_or_approved_archive")

def validate(policy, event):
    rules = policy["rules"]
    if any(rules.get(k) is not True for k in REQUIRED):
        raise ValueError("required control disabled")
    if rules.get("ahead_default") != "CANDIDATE" or rules.get("direct_unreviewed_integration") is not False:
        raise ValueError("unsafe integration rule")
    if rules.get("pr_base") != "main" or policy.get("authority") != "main":
        raise ValueError("invalid authority")
    pr = event.get("pull_request")
    if not isinstance(pr, dict) or not isinstance(pr.get("number"), int) or pr["number"] <= 0:
        raise ValueError("PR required")
    if pr.get("base", {}).get("ref") != "main":
        raise ValueError("PR must target main")
    head = pr.get("head", {})
    if not head.get("ref") or head["ref"] == "main" or not head.get("sha"):
        raise ValueError("invalid candidate head")
    return {"pr": pr["number"], "head": head["sha"], "decision": "CANDIDATE_ONLY"}

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--policy", required=True)
    p.add_argument("--event", required=True)
    args = p.parse_args()
    print(json.dumps(validate(json.loads(Path(args.policy).read_text()), json.loads(Path(args.event).read_text()))))
