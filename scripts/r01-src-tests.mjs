import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, sep } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
export const clinical = "src/lib/tools/formula-gate.test.ts";
const it = "src/lib/it-controls.test.ts";

export function discover(base = root) {
  const paths = readdirSync(join(base, "src"), { recursive: true, encoding: "utf8" })
    .map(file => "src/" + file.split(sep).join("/"))
    .filter(file => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file)).sort();
  const unsupported = paths.filter(file => !file.endsWith(".test.ts"));
  if (unsupported.length) throw new Error("Defina o runner para " + unsupported.join(", "));
  if (!paths.includes(clinical) || !paths.includes(it)) throw new Error("Controle obrigatório ausente");
  return paths;
}

export function run(files) {
  if (!files.length) throw new Error("Suíte vazia");
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.CE_ALIAS_HOOK;
  const result = spawnSync(process.execPath, [
    "--experimental-strip-types", "--import", "./scripts/alias-hook.mjs",
    "--test", "--test-concurrency=2", "--test-reporter=spec", ...files,
  ], { cwd: root, env, encoding: "utf8", timeout: 600000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stdout + result.stderr);
  return result.stdout;
}

export function additional(files) {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const direct = new Set(pkg.scripts.test.split(/\s+/));
  const wrapper = readFileSync(join(root, "scripts/it-controls.test.mjs"), "utf8");
  if (!wrapper.includes(it)) throw new Error("Verifique a execução dos controles de TI");
  return files.filter(file => file !== clinical && file !== it && !direct.has(file));
}

// A execução direta inclui UTC-024. Qualquer falha impede o aceite integral.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const files = discover();
  if (process.argv.length === 2) process.stdout.write(run(files));
  else if (process.argv.length === 3 && process.argv[2] === "--list") {
    const extra = new Set(additional(files));
    console.log(JSON.stringify(files.map(path => ({
      path, suite: path === clinical ? "UTC-024" : path === it ? "it-controls" :
        extra.has(path) ? "r01" : "package.json",
    })), null, 2));
  } else throw new Error("Uso: node scripts/r01-src-tests.mjs [--list]");
}
