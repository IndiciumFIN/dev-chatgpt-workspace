import copy
import importlib.util
import pathlib
import unittest
spec = importlib.util.spec_from_file_location("validator", pathlib.Path(__file__).with_name("ce-artifact-register-validate.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class RegisterTests(unittest.TestCase):
    def setUp(self):
        self.b, self.a, self.d, self.p = [m.load(n) for n in ("artifact-master-baseline-20261221.v1.json", "artifact-assessment-20261221.v1.json", "artifact-decision-destination.v1.json", "artifact-post-validation.v1.json")]
    def run_gate(self):
        return m.validate(self.b,self.a,self.d,self.p)
    def test_real_register(self):
        self.assertEqual(self.run_gate(),len(self.a["rows"]))
    def test_duplicate_assessment(self):
        self.a["rows"].append(copy.deepcopy(self.a["rows"][0]))
        with self.assertRaises(ValueError): self.run_gate()
    def test_missing_decision(self):
        self.d["rows"].pop()
        with self.assertRaises(ValueError): self.run_gate()
    def test_wrong_hash(self):
        self.d["rows"][0][1]="0"*40
        with self.assertRaises(ValueError): self.run_gate()
    def test_forged_approval(self):
        self.a["rows"][0]["semantic"]="REVIEWED"
        with self.assertRaises(ValueError): self.run_gate()
    def test_forged_main(self):
        self.p["verified"]=1
        with self.assertRaises(ValueError): self.run_gate()
    def test_wrong_evidence(self):
        self.p["evidence_commit"]="0"*40
        with self.assertRaises(ValueError): self.run_gate()
    def test_wrong_baseline(self):
        self.a["baseline_commit"]="0"*40
        with self.assertRaises(ValueError): self.run_gate()
    def test_wrong_count(self):
        self.a["counts"]["new_candidates"]+=1
        with self.assertRaises(ValueError): self.run_gate()
    def test_duplicate_post(self):
        self.p["rows"][1]=copy.deepcopy(self.p["rows"][0])
        with self.assertRaises(ValueError): self.run_gate()
if __name__ == "__main__":
    unittest.main()
