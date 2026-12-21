import type { ResultadoContrato } from "@/lib/tools/contracts";
import type { SituacaoReferencia } from "@/lib/tools/exames-reference";

export const exameResultadoContrato: ResultadoContrato = {
  schema_version: "1",
  canonical_id: "result.exames-laboratoriais",
  version: "1",
  status: "REVIEW_REQUIRED",
  updated_at: "2026-12-21",
  provenance_refs: ["src/lib/tools/exames-reference.ts"],
  tool_ref: "tool.exames-laboratoriais",
  raw_value_ref: "valor",
  normalized_value_ref: "situacao",
  precision_policy_ref: "as-entered",
  interpretation_ref: "interpretation.exames-laboratoriais",
  state: "CALCULATED",
  replay_hash_ref: "vector.exames.vcm",
  unit_ref: "exame.unidade",
};

export function estadoDoExame(situacao: SituacaoReferencia): ResultadoContrato["state"] {
  if (situacao === "indisponivel") return "INVALID";
  return "CALCULATED";
}
