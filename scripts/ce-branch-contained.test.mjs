import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));

test("trinta branches contidas continuam no censo e não são apagadas", () => {
  const census = read("registers/governance/ce-branch-contained-20261205.v1.json");
  const cohort = read("registers/governance/ce-branch-live-cohort-20261121.v1.json");
  const names = new Set(cohort.branches.map((row) => row.name));
  assert.equal(census.deletion, false);
  assert.equal(census.retirement, false);
  assert.equal(census.main_sha, "b878d13d48bc25048fa6bc9859211f819ff85e02");
  assert.equal(census.contained.length, 30);
  assert.equal(names.size, 60);
  for (const row of census.contained) {
    assert.equal(row.ahead, 0);
    assert.equal(row.status, "BEHIND");
    assert.equal(row.behind > 0, true, row.name);
    assert.equal(/^[0-9a-f]{40}$/.test(row.tip), true, row.name);
    assert.equal(names.has(row.name), true, row.name);
    assert.equal(census.privacy_excluded.includes(row.name), false);
  }
  assert.deepEqual(census.privacy_excluded, ["audit/ncos-pr52-privacy-projections-20261205"]);
  assert.equal(names.has("audit/ncos-pr52-privacy-projections-20261205"), false);
});
