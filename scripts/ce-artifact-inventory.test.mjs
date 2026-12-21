import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";

const cli = fileURLToPath(new URL("./ce-artifact-inventory.py", import.meta.url));

test("R02 inventaria o commit, resolve consumidores e preserva a última alteração", t => {
  const cwd = mkdtempSync(join(tmpdir(), "r02-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", ["-c", "user.name=R02", "-c", "user.email=test@example.org", ...args], { cwd, encoding: "utf8" }).trim();
  const put = (name, value) => writeFileSync(join(cwd, name), value);
  git("init", "-q");
  put("a.ts", 'import "./side";');
  put("side.ts", "export {};");
  put("schema.json", '{"properties":{"nested":{"$ref":"./base.json#/a"}}}');
  put("base.json", '{"version":"1.0"}');
  put("broken.json", "{");
  put("tab\tname.py", '__version__ = "1.1"\nimport json');
  git("add", ".");
  git("commit", "-qm", "initial");
  const original = git("rev-parse", "HEAD");
  put("side.ts", "export const side = 1;");
  git("commit", "-qam", "update");
  put("a.ts", "uncommitted");
  const rows = execFileSync("python3", [cli, "--history"], { cwd, encoding: "utf8" }).trim().split("\n").map(line => JSON.parse(line));
  const byPath = Object.fromEntries(rows.map(row => [row.path, row]));
  assert.equal(rows.length, 6);
  assert.equal(byPath["a.ts"].last_change.commit, original);
  assert.equal(byPath["side.ts"].last_change.commit, git("rev-parse", "HEAD"));
  assert.deepEqual(byPath["side.ts"].consumers, ["a.ts"]);
  assert.deepEqual(byPath["base.json"].consumers, ["schema.json"]);
  assert.equal(byPath["schema.json"].refs[0].kind, "$ref");
  assert.equal(byPath["tab\tname.py"].version, "1.1");
  assert.equal(byPath["broken.json"].analysis, "PARSE_ERROR");
  assert.ok(rows.every(row => row.review === "PENDING"));
  const { path, oid, baseline } = rows[0];
  const event = { id: "1", path, oid, baseline, reviewer: "fixture", decision: "HOLD", reason: "review", evidence: "test" };
  const replay = () => spawnSync("python3", [cli, "--reviews", "events"], { cwd, encoding: "utf8" });
  put("events", JSON.stringify(event));
  assert.equal(JSON.parse(replay().stdout.split("\n")[0]).review, "HOLD");
  put("events", JSON.stringify({ ...event, oid: "stale" }));
  assert.match(replay().stderr, /Stale review/);
  put("events", [event, event].map(e => JSON.stringify(e)).join("\n"));
  assert.match(replay().stderr, /Duplicate event/);
});

test("R02 cobre a árvore inteira do checkout e não aprova automaticamente", () => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const expected = execFileSync("git", ["ls-tree", "-rz", "--name-only", "HEAD"], { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).split("\0").filter(Boolean);
  const data = execFileSync("python3", [cli], { cwd, encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
  const rows = data.trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(rows.map(row => row.path), expected);
  assert.ok(rows.every(row => row.review === "PENDING"));
  console.log("R02 paths", rows.length);
});
