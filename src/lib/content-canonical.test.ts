import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const library = [
  "anatomia-fisiologia", "antissepticos", "cateteres", "cme", "curativos", "doencas",
  "epidemiologia", "exames-laboratoriais", "ferimentos", "geriatria", "legislacao", "luvas",
  "materiais-cirurgicos", "notificacao-compulsoria", "nutricao-paciente", "pediatria",
  "protocolos-enfermagem", "sae", "saude-mental", "seguranca-do-paciente", "seringa-referencia",
  "sinais-vitais", "sondas", "uti-emergencia", "vacinas", "vancomicina", "ventilacao-mecanica",
];

async function migrated() {
  const db = new PGlite();
  const names = (await readdir(new URL("../../migrations/", import.meta.url)))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  for (const name of names) {
    await db.exec(await readFile(new URL(`../../migrations/${name}`, import.meta.url), "utf8"));
  }
  return db;
}

test("biblioteca e curiosidades entram no objeto e não abrem em público", async () => {
  const db = await migrated();
  const again = await readFile(new URL("../../migrations/0059_conteudo_canonico.sql", import.meta.url), "utf8");
  await db.exec(again);

  const held = library.filter((slug) => slug !== "notificacao-compulsoria");
  const bound = await db.query<{ slug: string; kind: string; status: string }>(
    `select object.slug, object.kind, text.status
     from content_object as object
     join content_text as text on text.slug = object.slug and text.locale = 'pt-BR' and text.view = 'leitura'
     where object.slug = any($1::text[])
     order by object.slug`,
    [held],
  );
  assert.equal(bound.rows.length, held.length);
  assert.deepEqual(bound.rows.map((row) => row.slug), held);
  assert.ok(bound.rows.every((row) => row.kind === "biblioteca" && row.status === "rascunho"));

  const notice = await db.query<{ kind: string; origin_path: string; status: string }>(
    `select object.kind, object.origin_path, text.status
     from content_object as object
     join content_text as text on text.slug = object.slug and text.locale = 'pt-BR' and text.view = 'leitura'
     where object.slug = 'notificacao-compulsoria'`,
  );
  assert.equal(notice.rows[0].kind, "pagina");
  assert.equal(notice.rows[0].origin_path, "/notificacao-compulsoria.html");
  assert.equal(notice.rows[0].status, "publicado");

  const curiosities = await db.query<{ n: number; published: number }>(
    `select count(*)::int as n,
            count(*) filter (where text.status = 'publicado')::int as published
     from content_object as object
     join content_text as text on text.slug = object.slug
     where object.origin_path like '/curiosidades/%'`,
  );
  assert.equal(curiosities.rows[0].n, 87);
  assert.equal(curiosities.rows[0].published, 0);

  const open = await db.query<{ n: number }>(
    `select count(*)::int as n
     from content_alias as alias
     join content_text as text on text.slug = alias.slug and text.locale = alias.locale and text.view = alias.view
     where text.status = 'publicado'
       and (
         alias.slug = any($1::text[])
         or alias.slug in (select slug from content_object where origin_path like '/curiosidades/%')
       )`,
    [held],
  );
  assert.equal(open.rows[0].n, 0);

  const heart = await db.query<{ status: string }>(
    "select status from content_text where slug = 'coracao-humano' and locale = 'pt-BR'",
  );
  assert.equal(heart.rows[0].status, "publicado");
});
