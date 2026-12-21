import assert from "node:assert/strict";
import test from "node:test";
import { formulaContractCoverage, runFormulaVectors } from "./formula-gate.ts";

test("formula contract is alive for imc and gotejamento", () => {
  const coverage = formulaContractCoverage();
  assert.equal(coverage.declared, 2);
  assert.equal(coverage.covered, 2);
  assert.equal(coverage.vectored, 2);
  const run = runFormulaVectors();
  assert.equal(run.total, 3);
  assert.deepEqual(run.failures, []);
});
