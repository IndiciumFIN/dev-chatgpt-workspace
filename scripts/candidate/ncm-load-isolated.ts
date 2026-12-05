/**
 * Script candidato de carga isolada do NCM.
 * Não grava no banco remoto. Apenas baixa o JSON público, calcula SHA-256
 * e gera um relatório de conceitos para revisão.
 *
 * Uso local: node --experimental-strip-types scripts/candidate/ncm-load-isolated.ts
 */

import { createHash } from "node:crypto";

const NCM_URL = "https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json";

async function main() {
  const res = await fetch(NCM_URL);
  if (!res.ok) throw new Error(`NCM endpoint ${res.status}`);
  const text = await res.text();
  const hash = createHash("sha256").update(text).digest("hex");
  const json = JSON.parse(text);
  const nomenclaturas = Array.isArray(json.Nomenclaturas) ? json.Nomenclaturas : [];

  const report = {
    source: "ncm",
    endpoint: NCM_URL,
    fetched_at: new Date().toISOString(),
    sha256: hash,
    byte_size: Buffer.byteLength(text),
    concept_count: nomenclaturas.length,
    sample: nomenclaturas.slice(0, 5).map((item: any) => ({
      code: item.Codigo,
      description: item.Descricao,
      valid_from: item.Data_Inicio,
      valid_to: item.Data_Fim,
    })),
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
