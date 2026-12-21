import type { ResultadoContrato } from "@/lib/tools/contracts";

const identity = {
  schema_version: "1",
  version: "1",
  status: "REVIEW_REQUIRED" as const,
  updated_at: "2026-12-21",
  provenance_refs: ["registers/governance/ce-formula-viva-20261221.v1.json"],
};

function result(slug: string): ResultadoContrato {
  return {
    ...identity,
    canonical_id: `result.${slug}`,
    tool_ref: `tool.${slug}`,
    raw_value_ref: `raw.${slug}`,
    normalized_value_ref: `normalized.${slug}`,
    precision_policy_ref: `precision.${slug}`,
    interpretation_ref: `interpretation.${slug}`,
    state: "NOT_EVALUATED",
    replay_hash_ref: `replay.${slug}`,
  };
}

/** ResultadoContrato vivo. Nao e release. */
export const resultContracts: Record<string, ResultadoContrato> = {
  imc: result("imc"),
  gotejamento: result("gotejamento"),
  braden: result("braden"),
  morse: result("morse"),
  apgar: result("apgar"),
  aldrete: result("aldrete"),
  glasgow: result("glasgow"),
  fugulin: result("fugulin"),
  news: result("news"),
  sofa: result("sofa"),
  gasometria: result("gasometria"),
  apache: result("apache"),
};
