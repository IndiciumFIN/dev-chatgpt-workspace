import assert from "node:assert/strict";
import test from "node:test";
import { formulaContractCoverage, runFormulaVectors } from "./formula-gate.ts";
import { toolContracts } from "./tool-contracts.ts";

test("formula contract is alive for calculators and scales", () => {
  const coverage = formulaContractCoverage();
  assert.equal(coverage.declared, 6);
  assert.equal(coverage.covered, 6);
  assert.equal(coverage.vectored, 6);
  const run = runFormulaVectors();
  assert.equal(run.total, 11);
  assert.deepEqual(run.failures, []);
  for (const slug of Object.keys(toolContracts)) {
    assert.equal(toolContracts[slug].formula_ref, `formula.${slug}`);
    assert.equal(toolContracts[slug].release_gate, "HOLD_HUMAN");
    assert.ok(toolContracts[slug].test_vector_refs.length > 0);
  }
});
