import importlib.util
from pathlib import Path
import os
import subprocess
import tempfile
import unittest
import json

spec = importlib.util.spec_from_file_location("kernel", Path(__file__).with_name("ce-integrity-kernel.py"))
kernel = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kernel)

class IdentityTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        old = os.getcwd()
        os.chdir(tmp.name)
        self.addCleanup(os.chdir, old)
        self.git("init", "-b", "main")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.invalid")
        self.git("commit", "--allow-empty", "-m", "source")
        self.source = self.git("rev-parse", "HEAD")
        self.tree = self.git("rev-parse", "HEAD^{tree}")
    def git(self, *args):
        return subprocess.check_output(["git", *args], text=True).strip()
    def register(self, obj):
        p = Path("registers/governance/test.json")
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(obj))
        self.git("add", str(p))
        self.git("commit", "-m", "register")
    def test_valid(self):
        self.register({"snapshot_commit": self.source, "snapshot_tree": self.tree})
        self.assertEqual(kernel.verify_register_identities("HEAD"), 1)
    def test_commit_as_tree(self):
        self.register({"snapshot_commit": self.source, "snapshot_tree": self.source})
        with self.assertRaisesRegex(ValueError, "snapshot_tree mismatch"):
            kernel.verify_register_identities("HEAD")
    def test_missing_commit(self):
        self.register({"snapshot_tree": self.tree})
        with self.assertRaisesRegex(ValueError, "invalid snapshot_commit"):
            kernel.verify_register_identities("HEAD")

    def test_tree_as_commit(self):
        self.register({"snapshot_commit": self.tree, "snapshot_tree": self.tree})
        with self.assertRaisesRegex(ValueError, "not a commit"):
            kernel.verify_register_identities("HEAD")

    def test_missing_tree(self):
        self.register({"snapshot_commit": self.source})
        with self.assertRaisesRegex(ValueError, "missing snapshot_tree"):
            kernel.verify_register_identities("HEAD")

    def test_missing_both(self):
        p = Path(sorted(kernel.REQUIRED_PAIRS)[0])
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text("{}")
        self.git("add", str(p))
        self.git("commit", "-m", "empty")
        with self.assertRaisesRegex(ValueError, "invalid snapshot_commit"):
            kernel.verify_register_identities("HEAD")

    def test_multiple_errors(self):
        self.register({"snapshot_commit": self.source, "snapshot_tree": self.source})
        p = Path("registers/governance/second.json")
        p.write_text(json.dumps({"snapshot_tree": self.tree}))
        self.git("add", str(p))
        self.git("commit", "-m", "second")
        with self.assertRaises(ValueError) as ctx:
            kernel.verify_register_identities("HEAD")
        self.assertIn("test.json: snapshot_tree mismatch", str(ctx.exception))
        self.assertIn("second.json: invalid snapshot_commit", str(ctx.exception))

class ActivityTests(unittest.TestCase):
    def test_review_drift(self):
        row = dict(id="P01", pr=None, status="PLANNED")
        plan = dict(activities=[row])
        status = dict(activities=1, activity_status_counts={"PLANNED": 1})
        self.assertEqual(kernel.reconcile_activities(plan, plan, status), 1)
        for rows in ([dict(row, status="DONE")], [dict(row, pr=1)], [row, row], []):
            with self.assertRaises(ValueError):
                kernel.reconcile_activities(plan, dict(activities=rows), status)
        with self.assertRaises(ValueError):
            kernel.reconcile_activities(plan, plan, dict(status, activities=2))


class ProjectionTests(unittest.TestCase):
    def setUp(self):
        self.row = dict(path="a", oid="1", destination="b", evidence_commit="c",
                        decision="STAGED_PENDING_REVIEW", baseline_occurrence=False,
                        post_validation="PENDING_MAIN")
        self.a = dict(rows=[self.row], evidence_commit="c", counts={"quarantine_verified": 1})
        self.d = kernel.project(self.a)

    def test_candidate_absent_or_present(self):
        self.assertEqual(self.d["rows"], [["a", "1", "STAGED_PENDING_REVIEW", "b", "PENDING_MAIN"]])
        self.assertEqual(kernel.check_projection(self.a, self.d, {})["absent_candidates"], 1)
        self.assertEqual(kernel.check_projection(self.a, self.d, {"a": "1"})["matched"], 1)

    def test_missing_baseline_or_changed_oid(self):
        self.row["baseline_occurrence"] = True
        for tracked in ({}, {"a": "2"}):
            with self.assertRaises(ValueError):
                kernel.check_projection(self.a, self.d, tracked)

    def test_changed_destination(self):
        self.d["rows"][0][3] = "other"
        with self.assertRaises(ValueError):
            kernel.check_projection(self.a, self.d, {})

    def test_duplicate(self):
        self.a["rows"].append(self.row)
        with self.assertRaises(ValueError):
            kernel.project(self.a)


if __name__ == "__main__":
    unittest.main()
