import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { verifySourceSnapshot } from "./verify-source-snapshot.mjs";

test("source snapshot verifies bytes, not only file existence", () => {
  const tmp = mkdtempSync(join(tmpdir(), "ce-evidence-"));
  try {
    const root = join(tmp, "repo");
    mkdirSync(root);
    const bytes = Buffer.from("synthetic evidence fixture");
    const sha = createHash("sha256").update(bytes).digest("hex");
    writeFileSync(join(root, "source.txt"), bytes);
    writeFileSync(join(tmp, "outside.txt"), bytes);
    symlinkSync(join(tmp, "outside.txt"), join(root, "escape.txt"));
    assert.equal(verifySourceSnapshot(root, "source.txt", sha), true);
    for (const [ref, digest] of [["source.txt", "0".repeat(64)], ["source.txt", "f".repeat(64)], ["missing", sha], [".", sha], ["../outside.txt", sha], [join(tmp,"outside.txt"), sha], ["escape.txt", sha], ["source.txt", null]]) {
      assert.equal(verifySourceSnapshot(root, ref, digest), false, String(ref));
    }
    writeFileSync(join(root, "source.txt"), "changed");
    assert.equal(verifySourceSnapshot(root, "source.txt", sha), false);
  } finally { rmSync(tmp, {recursive:true,force:true}); }
});
