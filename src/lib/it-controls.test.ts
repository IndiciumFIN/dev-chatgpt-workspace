import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { patientStorage } from "./component-contract.ts";
import { assertAdminRole, assertProductionAuth } from "./publish-guard.ts";

async function schemaViolations(db: PGlite) {
  const result = await db.query<{ issue: string }>(`
    with recursive relations as (
      select c.oid, n.nspname || '.' || c.relname as name
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and n.nspname <> 'information_schema'
        and n.nspname !~ '^pg_'
    ), columns_in_scope(name, type_id) as (
      select r.name || '.' || a.attname, a.atttypid
      from relations r join pg_attribute a on a.attrelid = r.oid
      where a.attnum > 0 and not a.attisdropped
      union all
      select a.name, t.typbasetype from columns_in_scope a
      join pg_type t on t.oid = a.type_id where t.typtype = 'd'
    )
    select name || ': sem chave primária' as issue from relations r
    where not exists (select 1 from pg_constraint k where k.conrelid = r.oid and k.contype = 'p')
    union all
    select a.name || ': ' || format_type(t.oid, null)
    from columns_in_scope a join pg_type t on t.oid = a.type_id
    where t.typcategory = 'A' or t.oid in ('json'::regtype, 'jsonb'::regtype)
    order by 1
  `);
  return result.rows.map(({ issue }) => issue);
}

test("o catálogo distingue caminhos .json de tipos proibidos e detecta tabelas sem chave", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create table valid_path (id int primary key, path text);
    insert into valid_path values (1, 'data/file.json');
  `);
  assert.deepEqual(await schemaViolations(db), []);
  await db.exec(`
    create domain payload as jsonb;
    create table invalid_data (a json, b jsonb, c int[], d payload);
  `);
  assert.deepEqual(await schemaViolations(db), [
    "public.invalid_data.a: json",
    "public.invalid_data.b: jsonb",
    "public.invalid_data.c: integer[]",
    "public.invalid_data.d: jsonb",
    "public.invalid_data: sem chave primária",
  ].sort());
});

test("aplicar as migrations duas vezes preserva o esquema e não duplica o processo", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const names = (await readdir(new URL("../../migrations/", import.meta.url))).filter((name) => name.endsWith(".sql")).sort();
  const files = await Promise.all(names.map(async (name) => readFile(new URL(`../../migrations/${name}`, import.meta.url), "utf8")));
  for (const sql of files) await db.exec(sql);
  assert.deepEqual(await schemaViolations(db), []);
  for (const sql of files) await db.exec(sql);
  assert.deepEqual(await schemaViolations(db), []);
  const rows = await db.query("select id from process");
  assert.equal(rows.rows.length, 3);
  const settings = await db.query("select key from process_setting");
  assert.equal(settings.rows.length, 4);
});

test("só o administrador passa e a publicação com autenticação desligada não grava", () => {
  assert.throws(() => assertAdminRole("subscriber"), /administrador/);
  assert.doesNotThrow(() => assertAdminRole("admin"));
  assert.throws(() => assertProductionAuth({ VERCEL: "1", VITE_AUTH_ENABLED: "false" }), /desligada/);
  assert.doesNotThrow(() => assertProductionAuth({ VERCEL: "1", VITE_AUTH_ENABLED: "true" }));
  assert.doesNotThrow(() => assertProductionAuth({ VITE_AUTH_ENABLED: "false" }));
});

test("paciente não tem armazenamento e o navegador só guarda preferência", async () => {
  assert.equal(patientStorage, "nenhum");
  const chrome = await readFile(new URL("./chrome.tsx", import.meta.url), "utf8");
  const keys = [...new Set([...chrome.matchAll(/localStorage\.setItem\("([^"]+)"/g)].map((match) => match[1]))].sort();
  assert.deepEqual(keys, ["cde-consent", "cde-contrast", "cde-dyslexia", "cde-focus", "cde-font", "cde-locale", "cde-theme"]);
});

test("a gravação usa o usuário da sessão, não um id vindo do cliente", async () => {
  const source = await readFile(new URL("./source.functions.ts", import.meta.url), "utf8");
  assert.match(source, /saveSheetTx\(tx, \{ \.\.\.base, title: data\.title, lead: data\.lead \}, data\.published, context\.userId\)/);
  assert.equal(source.includes("userId: data.userId"), false);
});

test("o formulário da ferramenta marca obrigatório, erro e rótulo", async () => {
  const form = await readFile(new URL("../components/tools/clinical-form.tsx", import.meta.url), "utf8");
  assert.match(form, /aria-required="true"/);
  assert.match(form, /aria-invalid/);
  assert.match(form, /<fieldset/);
  assert.match(form, /<legend>/);
  const shell = await readFile(new URL("../components/site/shell.tsx", import.meta.url), "utf8");
  assert.match(shell, /className="skip-link"/);
  assert.match(shell, /aria-label=\{chrome\.t\("search"\)\}/);
});

test("toda tabela identificada nas migrations consta da revisão de 2FN e 3FN", async () => {
  const names = (await readdir(new URL("../../migrations/", import.meta.url))).filter((name) => name.endsWith(".sql"));
  const tables = new Set<string>();
  for (const name of names) {
    const sql = await readFile(new URL(`../../migrations/${name}`, import.meta.url), "utf8");
    for (const match of sql.matchAll(/create table if not exists "?(\w+)"?/gi)) tables.add(match[1]);
  }
  const proof = await readFile(new URL("../../it-book/docs/normalizacao.md", import.meta.url), "utf8");
  for (const table of tables) assert.match(proof, new RegExp(`\\| ${table} \\|`));
  assert.match(proof, /2FN: em chave composta/);
  assert.match(proof, /3FN: nenhuma coluna fora da chave/);
  assert.match(proof, /Não houve divisão/);
});
