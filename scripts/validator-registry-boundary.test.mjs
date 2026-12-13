import test from "node:test";
import { execFileSync } from "node:child_process";

test("candidate registry rejects self-declared approvals and untrusted schemas", () => {
  execFileSync(process.execPath, ["--experimental-strip-types", "--test", "src/lib/validators/registry.test.ts"], {stdio: "pipe"});
});
