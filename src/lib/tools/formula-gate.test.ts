import assert from "node:assert/strict";
import test from "node:test";
import { formulaContractCoverage, runFormulaVectors } from "./formula-gate.ts";
import { toolContracts } from "./tool-contracts.ts";

test("formula contract is alive for imc, gotejamento and exames-laboratoriais", () => {
  const coverage = formulaContractCoverage();
  assert.equal(coverage.declared, 3);
  assert.equal(coverage.covered, 3);
  assert.equal(coverage.vectored, 3);
  const run = runFormulaVectors();
  assert.equal(run.total, 4);
  assert.deepEqual(run.failures, []);
  for (const slug of ["imc", "gotejamento", "exames-laboratoriais"]) {
    assert.equal(toolContracts[slug].formula_ref, `formula.${slug}`);
    assert.equal(toolContracts[slug].release_gate, "HOLD_HUMAN");
    assert.ok(toolContracts[slug].test_vector_refs.length > 0);
  }
});
