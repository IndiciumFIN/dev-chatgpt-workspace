import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadToolContracts } from "./load-tool-contracts.mjs";
import { verifySourceSnapshot } from "./verify-source-snapshot.mjs";

test("unpreserved source records cannot claim SOURCE_QUALIFIED", () => {
  const runtime = loadToolContracts(process.cwd());
  const disk = JSON.parse(readFileSync("contracts/entities/tool-sources.v1.json", "utf8")).items;
  assert.deepEqual(runtime.fontes, disk);
  for (const source of runtime.fontes) {
    const valid = verifySourceSnapshot(process.cwd(), source.integrity?.snapshot_ref, source.integrity?.sha256);
    if (!valid) assert.equal(source.status, "HOLD_HUMAN", source.canonical_id);
  }
});
