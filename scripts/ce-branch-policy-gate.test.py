import copy
import importlib.util
import json
import unittest
from pathlib import Path
spec = importlib.util.spec_from_file_location("gate", Path(__file__).with_name("ce-branch-policy-gate.py"))
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)
class PolicyTests(unittest.TestCase):
    def setUp(self):
        self.policy = json.loads((Path(__file__).resolve().parents[1] / "registers/governance/artifact-branch-candidate-policy.v1.json").read_text())
        self.event = {"pull_request":{"number":309,"base":{"ref":"main"},"head":{"ref":"candidate","sha":"abc"}}}
    def test_candidate(self):
        self.assertEqual(gate.validate(self.policy,self.event)["decision"],"CANDIDATE_ONLY")
    def test_no_pr(self):
        with self.assertRaises(ValueError): gate.validate(self.policy,{})
    def test_wrong_base(self):
        self.event["pull_request"]["base"]["ref"]="other"
        with self.assertRaises(ValueError): gate.validate(self.policy,self.event)
    def test_disabled_controls(self):
        for key in gate.REQUIRED:
            with self.subTest(key=key):
                p=copy.deepcopy(self.policy)
                p["rules"][key]=False
                with self.assertRaises(ValueError): gate.validate(p,self.event)
    def test_ahead_not_approved(self):
        self.policy["rules"]["ahead_default"]="APPROVED"
        with self.assertRaises(ValueError): gate.validate(self.policy,self.event)
if __name__ == "__main__": unittest.main()
