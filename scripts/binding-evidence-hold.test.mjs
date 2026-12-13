import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadToolContracts } from "./load-tool-contracts.mjs";

test("unverified bindings and their dependent fields remain on hold", () => {
  const runtime = loadToolContracts();
  const items = [...runtime.bindings, ...runtime.campos, ...runtime.camposContexto];
  const stored = JSON.parse(readFileSync("contracts/entities/tool-bindings.v1.json", "utf8")).items;
  assert.deepEqual(JSON.parse(JSON.stringify(items)), stored);
  const byId = new Map(runtime.bindings.map(b => [b.canonical_id, b]));
  for (const b of runtime.bindings) {
    if (!b.evidence_bundle_ids?.length) assert.equal(b.status, "HOLD_HUMAN", b.canonical_id);
  }
  for (const f of [...runtime.campos, ...runtime.camposContexto]) {
    if (byId.get(f.authority_binding_ref)?.status === "HOLD_HUMAN") assert.equal(f.status, "HOLD_HUMAN", f.canonical_id);
  }
});
