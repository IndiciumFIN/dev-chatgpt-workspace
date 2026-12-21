"""Build a read-only dependency register using the existing inventory engine."""
import argparse
from collections import Counter
import importlib.util
import json
from pathlib import Path
spec = importlib.util.spec_from_file_location("inventory", Path(__file__).with_name("ce-artifact-inventory.py"))
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)

def reference_class(kind, value, target):
    if target is not None:
        return "RESOLVED_INTERNAL"
    if kind in ("dependencies", "devDependencies", "peerDependencies"):
        return "DECLARED_PACKAGE_CANDIDATE"
    if value.startswith(("https://", "http://", "mailto:")):
        return "EXTERNAL_URI_CANDIDATE"
    if kind == "import":
        if value.startswith(("./", "../", "@/")):
            return "UNRESOLVED_INTERNAL_CANDIDATE"
        return "PACKAGE_OR_ALIAS_CANDIDATE"
    if kind == "uses":
        if value.startswith("./"):
            return "UNRESOLVED_INTERNAL_CANDIDATE"
        return "EXTERNAL_ACTION_CANDIDATE"
    if kind == "python":
        return "PYTHON_MODULE_REVIEW"
    if kind in ("link", "$ref"):
        return "REFERENCE_REVIEW"
    return "UNKNOWN_REVIEW"


def build(baseline):
    expected = {r[0]: r for r in baseline["rows"] if r[1] == "blob"}
    rows = list(engine.inventory(baseline["baseline_commit"], False))
    actual = {r["path"]: r for r in rows if r["kind"] == "blob"}
    if len(actual) != len(expected) or actual.keys() != expected.keys():
        raise ValueError("Baseline coverage mismatch")
    result = []
    for name, row in sorted(actual.items()):
        if (row["oid"], row["mode"]) != (expected[name][3], expected[name][2]):
            raise ValueError("Baseline identity mismatch: " + name)
        result.append(dict(path=name, oid=row["oid"], analysis=row["analysis"],
                           refs=[dict(ref, classification=reference_class(ref["kind"], ref["value"], ref["target"])) for ref in row["refs"]], consumers=row["consumers"],
                           closure="HOLD_INCOMPLETE_STATIC_ANALYSIS"))
    return dict(protocol="CE.ARTIFACT.DEPENDENCY.v1", version="1.2.0",
                baseline_commit=baseline["baseline_commit"], rows=result,
                classification_counts=dict(sorted(Counter(ref["classification"] for r in result for ref in r["refs"]).items())),
                analysis_counts=dict(sorted(Counter(r["analysis"] for r in result).items())),
                counts=dict(artifacts=len(result), resolved=sum(
                    ref["target"] is not None for r in result for ref in r["refs"]),
                    unresolved=sum(ref["target"] is None for r in result for ref in r["refs"])),
                limitations=["Static extraction is partial", "Unresolved references may be external",
                             "No deletion or runtime safety approval"])

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(json.loads(args.baseline.read_text(encoding="utf-8"))), sort_keys=True))
