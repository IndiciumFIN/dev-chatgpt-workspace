import assert from "node:assert/strict";
import test from "node:test";
import { formulaContractCoverage, runFormulaVectors } from "./formula-gate.ts";
import { toolContracts } from "./tool-contracts.ts";

test("lote 3 formula contracts are alive", () => {
  const coverage = formulaContractCoverage();
  assert.ok(coverage.declared >= 36);
  assert.equal(coverage.covered, coverage.declared);
  assert.equal(coverage.vectored, coverage.declared);
  const run = runFormulaVectors();
  assert.deepEqual(run.failures, []);
  for (const slug of Object.keys(toolContracts)) {
    assert.equal(toolContracts[slug].formula_ref, `formula.${slug}`);
    assert.equal(toolContracts[slug].release_gate, "HOLD_HUMAN");
  }
});
