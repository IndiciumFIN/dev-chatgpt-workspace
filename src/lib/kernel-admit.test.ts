import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { Sql } from "./db.ts";
import { admit, admitOrder, legacyExecution, manifestStatus, LEGACY_UNTRUSTED_VALIDATOR_IDS, type AdmitInput } from "./kernel-admit.ts";
import { signAllowDecision, signClosedAdmission } from "./policy-signature.ts";

const allow = { code: "publicar", active: true, effect: "allow" as const };
const testSecret = "kernel-admit-test-secret";

function signed(input: AdmitInput): AdmitInput {
  return {
    ...input,
    signatureKey: testSecret,
    policySignature: signClosedAdmission(
      {
        workOrderId: input.workOrderId,
        policyCodes: input.policyCodes,
        validatorIds: input.validatorIds ?? [],
        ownerId: input.ownerId ?? "",
        approverId: input.approverId ?? "",
        executionRequested: input.executionRequested === true,
      },
      testSecret,
    ),
  };
}

test("validador vazio não admite e o kernel não se aprova", () => {
  const empty = admit(
    signed({
      workOrderId: "wo-1",
      policyCodes: ["publicar"],
      rules: [allow],
      validators: [],
      approverId: "admin-1",
      ownerId: "autor-1",
    }),
  );
  assert.equal(empty.outcome, "reject");
  assert.equal(empty.reason, "validators-required");

  const self = admit(
    signed({
      workOrderId: "wo-1",
      policyCodes: ["publicar"],
      rules: [allow],
      validators: [true],
      approverId: "kernel",
      ownerId: "autor-1",
      validatorIds: ["forma"],
      bundle_signature_verified: true,
    }),
  );
  assert.equal(self.outcome, "hold");
  assert.equal(self.reason, "human-approval-required");
  assert.notEqual(self.outcome, "admit");
  assert.deepEqual(manifestStatus(self, "kernel"), { status: "draft", approvedBy: null });

  const denied = admit(
    signed({
      workOrderId: "wo-1",
      policyCodes: ["publicar"],
      rules: [{ code: "publicar", active: true, effect: "deny" }],
      validators: [true],
      approverId: "admin-1",
      ownerId: "autor-1",
    }),
  );
  assert.equal(denied.reason, "policy-denied:publicar");

  const missingIds = admit(
    signed({
      workOrderId: "wo-1",
      policyCodes: ["publicar"],
      rules: [allow],
      validators: [true],
      approverId: "admin-1",
      ownerId: "autor-1",
    }),
  );
  assert.equal(missingIds.outcome, "reject");
  assert.equal(missingIds.reason, "validator-evidence-invalid");

  const oldSignature = admit({
    workOrderId: "wo-1",
    policyCodes: ["publicar"],
    rules: [allow],
    validators: [true],
    validatorIds: ["forma"],
    approverId: "admin-1",
    ownerId: "autor-1",
    signatureKey: testSecret,
    policySignature: signAllowDecision({ workOrderId: "wo-1", policyCodes: ["publicar"] }, testSecret),
  });
  assert.equal(oldSignature.reason, "policy-signature-failed");

  const admitted = admit(
    signed({
      workOrderId: "wo-1",
      policyCodes: ["publicar"],
      rules: [allow],
      validators: [true],
      validatorIds: ["forma"],
      approverId: "admin-1",
      ownerId: "autor-1",
      bundle_signature_verified: false,
    }),
  );
  assert.equal(admitted.outcome, "reject");
  assert.equal(admitted.reason, "validator-not-executed:forma");
  assert.deepEqual(manifestStatus(admitted, "admin-1"), { status: "draft", approvedBy: null });
});

test("validadores legados que retornam true não podem admitir um pedido", () => {
  const base: AdmitInput = {
    workOrderId: "wo-legacy-gate",
    policyCodes: ["publicar"],
    rules: [allow],
    validators: [true],
    approverId: "admin-1",
    ownerId: "autor-1",
  };

  assert.equal(LEGACY_UNTRUSTED_VALIDATOR_IDS.length, 9);
  for (const id of LEGACY_UNTRUSTED_VALIDATOR_IDS) {
    assert.deepEqual(legacyExecution(id, true), { outcome: "reject", reason: `legacy-validator-untrusted:${id}` });
    assert.deepEqual(
      admit(signed({ ...base, validatorIds: [id] })),
      { outcome: "reject", reason: `legacy-validator-untrusted:${id}` },
      id,
    );
  }
  assert.equal(
    admit(signed({ ...base, validatorIds: ["  HUMAN_REVIEW_VALIDATOR  "] })).reason,
    "legacy-validator-untrusted:human_review_validator",
  );
  assert.equal(admit(signed({ ...base, validatorIds: [""] })).reason, "validator-evidence-invalid");
  assert.equal(admit(signed({ ...base, validators: [true], validatorIds: [] })).reason, "validator-evidence-invalid");
  assert.equal(
    admit(signed({ ...base, validators: ["false" as unknown as boolean], validatorIds: ["forma"] })).reason,
    "validator-failed",
  );
  assert.equal(admit(signed({ ...base, validatorIds: ["forma"] })).reason, "validator-not-executed:forma");
  assert.equal(
    admit(signed({ ...base, validatorIds: ["policy_bound_validator"] })).reason,
    "validator-not-executed:policy_bound_validator",
  );
});

test("booleano do chamador não verifica a assinatura; forja e payload adulterado rejeitam", () => {
  const base: AdmitInput = {
    workOrderId: "wo-1",
    policyCodes: ["publicar"],
    rules: [allow],
    validators: [true],
    approverId: "admin-1",
    ownerId: "autor-1",
  };

  const forgedFlag = admit({ ...base, bundle_signature_verified: true });
  assert.equal(forgedFlag.outcome, "reject");
  assert.equal(forgedFlag.reason, "policy-signature-failed");

  const missing = admit({ ...base, signatureKey: testSecret, bundle_signature_verified: true });
  assert.equal(missing.outcome, "reject");
  assert.equal(missing.reason, "policy-signature-failed");

  const wrong = admit({
    ...base,
    signatureKey: testSecret,
    policySignature: "a".repeat(64),
    bundle_signature_verified: true,
  });
  assert.equal(wrong.outcome, "reject");
  assert.equal(wrong.reason, "policy-signature-failed");

  const tampered = admit({
    ...base,
    signatureKey: testSecret,
    policySignature: signAllowDecision({ workOrderId: "wo-2", policyCodes: ["publicar"] }, testSecret),
    bundle_signature_verified: true,
  });
  assert.equal(tampered.outcome, "reject");
  assert.equal(tampered.reason, "policy-signature-failed");

  const kernelUnsigned = admit({ ...base, approverId: "kernel", bundle_signature_verified: true });
  assert.equal(kernelUnsigned.outcome, "reject");
  assert.equal(kernelUnsigned.reason, "policy-signature-failed");
  assert.notEqual(kernelUnsigned.outcome, "admit");
});

test("assinatura válida admite só com política, validador e pessoa", () => {
  const valid = admit(
    signed({
      workOrderId: "wo-9",
      policyCodes: ["arquivo", "publicar"],
      rules: [
        { code: "publicar", active: true, effect: "allow" },
        { code: "arquivo", active: true, effect: "allow" },
      ],
      validators: [true, true],
      validatorIds: ["forma", "arquivo"],
      approverId: "admin-9",
      ownerId: "autor-9",
    }),
  );
  assert.equal(valid.outcome, "reject");
  assert.equal(valid.reason, "validator-not-executed:forma");

  const held = admit(
    signed({
      workOrderId: "wo-9",
      policyCodes: ["arquivo", "publicar"],
      rules: [
        { code: "publicar", active: true, effect: "allow" },
        { code: "arquivo", active: true, effect: "allow" },
      ],
      validators: [true, true],
      validatorIds: ["forma", "arquivo"],
      approverId: "kernel",
      ownerId: "autor-9",
    }),
  );
  assert.equal(held.outcome, "hold");
  assert.equal(held.reason, "human-approval-required");

  const samePerson = admit(
    signed({
      workOrderId: "wo-9",
      policyCodes: ["publicar"],
      rules: [allow],
      validators: [true],
      validatorIds: ["forma"],
      approverId: "admin-9",
      ownerId: "admin-9",
    }),
  );
  assert.equal(samePerson.outcome, "reject");
  assert.equal(samePerson.reason, "approver-must-differ-from-owner");

  const executing = admit(
    signed({
      workOrderId: "wo-9",
      policyCodes: ["publicar"],
      rules: [allow],
      validators: [true],
      validatorIds: ["forma"],
      approverId: "admin-9",
      ownerId: "autor-9",
      executionRequested: true,
    }),
  );
  assert.equal(executing.outcome, "reject");
  assert.equal(executing.reason, "execution-not-authorized");
});

function asSql(db: PGlite): Sql {
  const sql = (async (strings: TemplateStringsArray, ...values: unknown[]) => {
    let text = strings[0];
    for (let i = 0; i < values.length; i += 1) text += `$${i + 1}${strings[i + 1]}`;
    const result = await db.query(text, values);
    return result.rows;
  }) as Sql;
  sql.query = async <T = Record<string, unknown>>(text: string, params: unknown[] = []) =>
    (await db.query(text, params)).rows as T[];
  return sql;
}

function proofFor(
  workOrderId: string,
  policyCodes: string[],
  validatorIds: string[],
  policySignature?: string,
) {
  return {
    signatureKey: testSecret,
    policySignature:
      policySignature ??
      signClosedAdmission(
        {
          workOrderId,
          policyCodes,
          validatorIds,
          ownerId: "autor-1",
          approverId: "admin-1",
          executionRequested: false,
        },
        testSecret,
      ),
  };
}

test("a admissão grava tabela e não aprova sem validador", async () => {
  const db = new PGlite();
  const base = new URL("../../migrations/", import.meta.url);
  for (const name of ["0006_governance.sql", "0008_canonical.sql", "0025_dictionary.sql", "0026_control_plane.sql", "0027_kernel_admission.sql", "0028_order_policy_rules.sql", "0056_kernel_independente.sql"]) {
    await db.exec(await readFile(new URL(name, base), "utf8"));
  }
  const sql = asSql(db);
  await db.exec(`
    insert into kernel_order (id, title, approver_id, owner_id) values
      ('wo-vazio', 'Sem validador', 'admin-1', 'autor-1'),
      ('wo-ok', 'Completa', 'admin-1', 'autor-1'),
      ('wo-nega', 'Regra negada', 'admin-1', 'autor-1'),
      ('wo-forja', 'Assinatura forjada', 'admin-1', 'autor-1'),
      ('wo-stub', 'Validador placeholder legado', 'admin-1', 'autor-1'),
      ('wo-bound', 'Política conferida, passed falso', 'admin-1', 'autor-1'),
      ('wo-trocada', 'Assinatura de outra política', 'admin-1', 'autor-1');
    insert into kernel_order_policy (order_id, package_id, rule_id) values
      ('wo-vazio', 'acesso', 'admin-publica-idioma'),
      ('wo-ok', 'acesso', 'admin-publica-idioma'),
      ('wo-nega', 'acesso', 'agente-nao-publica'),
      ('wo-forja', 'acesso', 'admin-publica-idioma'),
      ('wo-stub', 'acesso', 'admin-publica-idioma'),
      ('wo-bound', 'acesso', 'admin-publica-idioma'),
      ('wo-trocada', 'acesso', 'admin-publica-idioma');
    insert into kernel_validator (order_id, id, passed, note) values
      ('wo-ok', 'forma', true, 'Conferido'),
      ('wo-nega', 'forma', true, 'Conferido'),
      ('wo-forja', 'forma', true, 'Conferido'),
      ('wo-stub', 'human_review_validator', true, 'Legacy true must not admit'),
      ('wo-bound', 'policy_bound_validator', false, 'O booleano não é a prova'),
      ('wo-trocada', 'policy_bound_validator', true, 'Passed verdadeiro não troca a política');
  `);
  assert.equal(
    (await admitOrder(sql, "wo-vazio", proofFor("wo-vazio", ["admin-publica-idioma"], []))).reason,
    "validators-required",
  );
  assert.equal(
    (await admitOrder(sql, "wo-nega", proofFor("wo-nega", ["agente-nao-publica"], ["forma"]))).reason,
    "policy-denied:agente-nao-publica",
  );
  assert.equal(
    (
      await admitOrder(sql, "wo-forja", {
        ...proofFor("wo-forja", ["admin-publica-idioma"], ["forma"], "deadbeef"),
        bundle_signature_verified: true,
      })
    ).reason,
    "policy-signature-failed",
  );
  assert.equal(
    (await admitOrder(sql, "wo-stub", proofFor("wo-stub", ["admin-publica-idioma"], ["human_review_validator"]))).reason,
    "legacy-validator-untrusted:human_review_validator",
  );
  assert.equal((await admitOrder(sql, "wo-ok", proofFor("wo-ok", ["admin-publica-idioma"], ["forma"]))).reason, "validator-not-executed:forma");
  assert.equal(
    (await admitOrder(sql, "wo-bound", proofFor("wo-bound", ["admin-publica-idioma"], ["policy_bound_validator"]))).outcome,
    "admit",
  );
  assert.equal(
    (await admitOrder(sql, "wo-trocada", proofFor("wo-trocada", ["outra-politica"], ["policy_bound_validator"]))).reason,
    "policy-signature-failed",
  );
  const rows = await db.query<{ id: string; status: string; manifest: string; approved_by: string | null }>(`
    select o.id, o.status, m.status as manifest, m.approved_by
    from kernel_order o
    join kernel_manifest m on m.order_id = o.id
    order by o.id
  `);
  const byId = new Map(rows.rows.map((row) => [row.id, row]));
  assert.equal(byId.get("wo-vazio")?.status, "rejeitada");
  assert.equal(byId.get("wo-vazio")?.manifest, "rascunho");
  assert.equal(byId.get("wo-ok")?.status, "rejeitada");
  assert.equal(byId.get("wo-ok")?.manifest, "rascunho");
  assert.equal(byId.get("wo-ok")?.approved_by, null);
  assert.equal(byId.get("wo-bound")?.status, "admitida");
  assert.equal(byId.get("wo-bound")?.manifest, "aprovado");
  assert.equal(byId.get("wo-bound")?.approved_by, "admin-1");
  assert.equal(byId.get("wo-trocada")?.status, "rejeitada");
  assert.equal(byId.get("wo-trocada")?.manifest, "rascunho");
  assert.equal(byId.get("wo-trocada")?.approved_by, null);
  assert.equal(byId.get("wo-nega")?.approved_by, null);
  assert.equal(byId.get("wo-forja")?.status, "rejeitada");
  assert.equal(byId.get("wo-forja")?.manifest, "rascunho");
  assert.equal(byId.get("wo-forja")?.approved_by, null);
  assert.equal(byId.get("wo-stub")?.status, "rejeitada");
  assert.equal(byId.get("wo-stub")?.manifest, "rascunho");
  assert.equal(byId.get("wo-stub")?.approved_by, null);
});

test("nas 59 migrations o validador executado ignora passed e a política trocada não admite", async () => {
  const db = new PGlite();
  const names = (await readdir(new URL("../../migrations/", import.meta.url))).filter((name) => name.endsWith(".sql")).sort();
  assert.equal(names.length, 59);
  for (const name of names) await db.exec(await readFile(new URL(`../../migrations/${name}`, import.meta.url), "utf8"));
  const sql = asSql(db);
  await db.exec(`
    insert into kernel_order (id, title, approver_id, owner_id) values
      ('wo-bound', 'Política', 'admin-1', 'autor-1'),
      ('wo-forma', 'Forma', 'admin-1', 'autor-1'),
      ('wo-stub', 'Legado', 'admin-1', 'autor-1');
    insert into kernel_order_policy (order_id, package_id, rule_id) values
      ('wo-bound', 'acesso', 'admin-publica-idioma'),
      ('wo-forma', 'acesso', 'admin-publica-idioma'),
      ('wo-stub', 'acesso', 'admin-publica-idioma');
    insert into kernel_validator (order_id, id, passed, note) values
      ('wo-bound', 'policy_bound_validator', false, 'ignorado'),
      ('wo-forma', 'forma', true, 'nao'),
      ('wo-stub', 'human_review_validator', true, 'nao');
  `);
  assert.equal((await admitOrder(sql, "wo-bound", proofFor("wo-bound", ["admin-publica-idioma"], ["policy_bound_validator"]))).outcome, "admit");
  assert.equal((await admitOrder(sql, "wo-forma", proofFor("wo-forma", ["admin-publica-idioma"], ["forma"]))).reason, "validator-not-executed:forma");
  assert.equal((await admitOrder(sql, "wo-stub", proofFor("wo-stub", ["admin-publica-idioma"], ["human_review_validator"]))).reason, "legacy-validator-untrusted:human_review_validator");
  for (const id of LEGACY_UNTRUSTED_VALIDATOR_IDS) {
    if (id === "human_review_validator") continue;
    await db.exec(`
      insert into kernel_order (id, title, approver_id, owner_id) values ('wo-${id}', 'Legado', 'admin-1', 'autor-1');
      insert into kernel_order_policy (order_id, package_id, rule_id) values ('wo-${id}', 'acesso', 'admin-publica-idioma');
      insert into kernel_validator (order_id, id, passed, note) values ('wo-${id}', '${id}', true, 'passed ignorado');
    `);
    assert.equal((await admitOrder(sql, `wo-${id}`, proofFor(`wo-${id}`, ["admin-publica-idioma"], [id]))).reason, `legacy-validator-untrusted:${id}`);
    const row = await db.query<{ manifest: string }>("select m.status as manifest from kernel_manifest m where m.order_id = $1", [`wo-${id}`]);
    assert.equal(row.rows[0].manifest, "rascunho");
  }
  const rows = await db.query<{ id: string; status: string; manifest: string }>(
    "select o.id, o.status, m.status as manifest from kernel_order o join kernel_manifest m on m.order_id = o.id order by o.id",
  );
  const byId = new Map(rows.rows.map((row) => [row.id, row]));
  assert.equal(byId.get("wo-bound")?.manifest, "aprovado");
  assert.equal(byId.get("wo-forma")?.manifest, "rascunho");
  assert.equal(byId.get("wo-stub")?.manifest, "rascunho");
});

