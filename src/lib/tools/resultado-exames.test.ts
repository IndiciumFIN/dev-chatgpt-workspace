import assert from "node:assert/strict";
import test from "node:test";
import { examesData } from "./exames-laboratoriais.data.ts";
import { interpretar } from "./exames-reference.ts";
import { estadoDoExame, exameResultadoContrato } from "./resultado-exames.ts";

test("exam interpretation becomes a governed result", () => {
  const vcm = examesData.find((exame) => exame.id === "vcm");
  assert.ok(vcm);
  assert.equal(exameResultadoContrato.tool_ref, "tool.exames-laboratoriais");
  assert.equal(estadoDoExame(interpretar(vcm, 90, "nao-informado").situacao), "CALCULATED");
  assert.equal(estadoDoExame(interpretar(vcm, 70, "nao-informado").situacao), "CALCULATED");
  assert.equal(estadoDoExame(interpretar(vcm, 110, "nao-informado").situacao), "CALCULATED");
  assert.equal(interpretar(vcm, 90, "nao-informado").situacao, "na-faixa");
  assert.equal(interpretar(vcm, 70, "nao-informado").situacao, "abaixo");
  assert.equal(interpretar(vcm, 110, "nao-informado").situacao, "acima");
  assert.equal(estadoDoExame("indisponivel"), "INVALID");
});
