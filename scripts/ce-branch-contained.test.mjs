import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));

test("trinta branches contidas estão aposentadas no censo e o tip confere", () => {
  const census = read("registers/governance/ce-branch-contained-20261205.v1.json");
  const cohort = read("registers/governance/ce-branch-live-cohort-20261121.v1.json");
  const names = new Set(cohort.branches.map((row) => row.name));
  const retired = new Map(cohort.technical_retirement.rows.filter((row) => row.state === "RETIRED_TECHNICAL").map((row) => [row.branch, row.source_sha]));
  assert.equal(census.deletion, true);
  assert.equal(census.retirement, true);
  assert.equal(census.contained.length, 30);
  assert.equal(retired.size, 30);
  assert.equal(names.size, 67);
  assert.equal(cohort.inventory_reconciliation_20261212.previous_counts.ce, 60);
  for (const row of census.contained) {
    assert.equal(row.ahead, 0);
    assert.equal(retired.get(row.name), row.tip);
    assert.equal(names.has(row.name), true, row.name);
    assert.equal(census.privacy_excluded.includes(row.name), false);
  }
  assert.deepEqual(census.privacy_excluded, ["audit/ncos-pr52-privacy-projections-20261205"]);
  assert.equal(names.has("audit/ncos-pr52-privacy-projections-20261205"), true);
  assert.equal(retired.has("audit/ncos-pr52-privacy-projections-20261205"), false);
  assert.equal(cohort.ref_exceptions.absent_sha_pinned.find(r => r.branch === "audit/ncos-pr52-privacy-projections-20261205")?.reason, "PRIVACY_HOLD");
});
