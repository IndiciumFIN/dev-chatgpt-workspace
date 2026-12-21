import assert from "node:assert/strict";
import test from "node:test";
import { formulaContractCoverage, runFormulaVectors } from "./formula-gate.ts";
import { toolContracts } from "./tool-contracts.ts";

test("formula contract is alive for imc and gotejamento", () => {
  const coverage = formulaContractCoverage();
  assert.equal(coverage.declared, 2);
  assert.equal(coverage.covered, 2);
  assert.equal(coverage.vectored, 2);
  const run = runFormulaVectors();
  assert.equal(run.total, 3);
  assert.deepEqual(run.failures, []);
  for (const slug of ["imc", "gotejamento"]) {
    assert.equal(toolContracts[slug].formula_ref, `formula.${slug}`);
    assert.equal(toolContracts[slug].release_gate, "HOLD_HUMAN");
    assert.ok(toolContracts[slug].test_vector_refs.length > 0);
  }
});
