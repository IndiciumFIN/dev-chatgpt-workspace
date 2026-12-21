import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { additional, clinical, discover, run } from "./r01-src-tests.mjs";

test("R01 descobre novos testes e recusa formatos sem runner", t => {
  const base = mkdtempSync(join(tmpdir(), "r01-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  function add(file) {
    mkdirSync(join(base, dirname(file)), { recursive: true });
    writeFileSync(join(base, file), "");
  }
  add(clinical);
  assert.throws(() => discover(base), /obrigatório/);
  add("src/lib/it-controls.test.ts");
  add("src/new/nested.test.ts");
  assert.deepEqual(additional(discover(base)), ["src/new/nested.test.ts"]);
  add("src/new/other.spec.tsx");
  assert.throws(() => discover(base), /runner/);
});

test("R01 executa testes adicionais de src com alias e sem liberação clínica", t => {
  const files = additional(discover());
  t.diagnostic("UTC-024 permanece obrigatório para aceite integral: node scripts/r01-src-tests.mjs");
  t.diagnostic(files.length + " arquivos adicionais");
  run(files);
});
