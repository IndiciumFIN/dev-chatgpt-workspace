import { readFileSync, realpathSync, statSync } from "node:fs";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { createHash } from "node:crypto";

// A valid digest is not evidence unless it matches an actual preserved file.
// Reject external paths and symlink escapes; evidence must be inside the repository.
export function verifySourceSnapshot(root, ref, sha) {
  if (typeof sha !== "string" || !/^[a-f0-9]{64}$/.test(sha) || sha === "0".repeat(64)) return false;
  if (typeof ref !== "string" || !ref.trim() || isAbsolute(ref)) return false;
  try {
    const base = realpathSync(root);
    const file = realpathSync(resolve(base, ref));
    const rel = relative(base, file);
    if (!rel || isAbsolute(rel) || rel === ".." || rel.startsWith(".." + sep) || !statSync(file).isFile()) return false;
    return createHash("sha256").update(readFileSync(file)).digest("hex") === sha;
  } catch { return false; }
}
