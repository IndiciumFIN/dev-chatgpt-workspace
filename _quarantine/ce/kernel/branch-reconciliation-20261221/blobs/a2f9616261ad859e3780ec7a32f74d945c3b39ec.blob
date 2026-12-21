import assert from "node:assert/strict";
import test from "node:test";
import { resultContracts } from "./result-contracts.ts";

test("ResultadoContrato is alive for core tools", () => {
  const slugs = Object.keys(resultContracts);
  assert.ok(slugs.length >= 12);
  for (const slug of slugs) {
    const r = resultContracts[slug];
    assert.equal(r.tool_ref, `tool.${slug}`);
    assert.equal(r.canonical_id, `result.${slug}`);
    assert.equal(r.state, "NOT_EVALUATED");
    assert.ok(r.interpretation_ref.startsWith("interpretation."));
  }
});
