import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import test from "node:test";

// Run the TypeScript suite with the same flags as the other src tests.
test("controles de TI e migrations", { timeout: 180_000 }, () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, [
    "--experimental-strip-types", "--test", "src/lib/it-controls.test.ts",
  ], { cwd: new URL("../", import.meta.url), env, encoding: "utf8", timeout: 170_000 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
