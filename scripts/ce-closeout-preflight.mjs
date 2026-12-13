import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

// Offline preflight only. Never mutates GitHub. Evidence must be verified
// by an independent operator against the exact merged revision.
export function validateCloseout({ governance, attestation, observed }) {
  const errors = [];
  const check = (ok, reason) => { if (!ok) errors.push(reason); };
  const hex = x => typeof x === "string" && /^[0-9a-f]{40}$/.test(x);
  check(governance?.authorization?.issueClosure === true, "issue-closure-not-authorized");
  check(governance?.authorization?.merge === true, "merge-not-authorized");
  check(observed?.merged === true && observed?.pr === 273, "pr273-not-merged");
  check(hex(observed?.headSha) && observed.headSha === attestation?.reviewedHeadSha, "head-not-reviewed");
  check(hex(observed?.mergeSha) && observed.mergeSha === attestation?.mergedSha, "merge-sha-not-attested");
  check(observed?.requiredChecksVerified === true, "required-checks-not-verified");
  check(attestation?.independentReview === true, "independent-review-missing");
  const entries = attestation?.items;
  check(Array.isArray(entries) && entries.length > 0, "no-item-evidence");
  const seen = new Set();
  for (const row of Array.isArray(entries) ? entries : []) {
    const key = row?.kind + ":" + row?.number;
    check(["issue", "pr"].includes(row?.kind) && Number.isSafeInteger(row?.number) && row.number > 0, "invalid-item");
    check(!seen.has(key), "duplicate-item");
    seen.add(key);
    check(row?.decision === "CLOSE_COMPLETED" && row?.independentReview === true && row?.evidenceVerified === true && typeof row?.evidenceRef === "string" && row.evidenceRef.trim().length > 0, "unverified-item:" + key);
  }
  return { passed: errors.length === 0, errors, mutationAuthorized: false };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 5) throw Error("usage: node scripts/ce-closeout-preflight.mjs governance.json attestation.json observed.json");
    const [governance, attestation, observed] = process.argv.slice(2).map(path => JSON.parse(readFileSync(path, "utf8")));
    const result = validateCloseout({ governance, attestation, observed });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.passed ? 0 : 1;
  } catch (error) { console.error(String(error)); process.exitCode = 1; }
}
