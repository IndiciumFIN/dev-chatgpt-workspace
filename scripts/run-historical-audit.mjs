import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Explicit read-only historical validators. Never accept arbitrary paths or shell commands.
export const validators = Object.freeze({
  context: "scripts/check-context-invariants.mjs",
  curiosidades: "scripts/test-curiosidades-snapshot.mjs",
  i18n: "scripts/test-locale-registry.mjs",
  "country-icons-evidence": "scripts/test-country-icon-evidence.mjs",
  "country-icons-a11y": "scripts/test-country-icon-a11y.mjs",
  "focus-colors-i18n": "scripts/test-focus-colors-i18n.mjs",
});
const root = fileURLToPath(new URL("../", import.meta.url));
export function run(args, spawn = spawnSync, log = console) {
  if (args.length !== 1 || (args[0] !== "all" && !Object.hasOwn(validators, args[0]))) {
    log.error("Usage: node scripts/run-historical-audit.mjs <all|" + Object.keys(validators).join("|") + ">");
    return 2;
  }
  const ids = args[0] === "all" ? Object.keys(validators) : args;
  let failed = 0;
  for (const id of ids) {
    const result = spawn(process.execPath, [resolve(root, validators[id])], {
      cwd: root, shell: false, stdio: "inherit", timeout: 120000,
    });
    const pass = result.status === 0 && !result.error && !result.signal;
    log.log(id + ": " + (pass ? "PASS" : "FAIL"));
    if (!pass) failed++;
  }
  log.log(JSON.stringify({ attempted: ids.length, passed: ids.length - failed, failed }));
  return failed ? 1 : 0;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  process.exitCode = run(process.argv.slice(2));
}
