import assert from "node:assert/strict";
import test from "node:test";
import { interpretationContracts } from "./interpretation-contracts.ts";

test("InterpretacaoContrato is alive for core tools", () => {
  const slugs = Object.keys(interpretationContracts);
  assert.ok(slugs.length >= 12);
  for (const slug of slugs) {
    const i = interpretationContracts[slug];
    assert.equal(i.result_ref, `result.${slug}`);
    assert.equal(i.canonical_id, `interpretation.${slug}`);
    assert.equal(i.jurisdiction, "BR");
    assert.ok(i.limitations.length > 0);
    assert.equal(i.review_state, "REVIEW_REQUIRED");
  }
});
