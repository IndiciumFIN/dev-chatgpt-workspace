import type { InterpretacaoContrato } from "@/lib/tools/contracts";

const identity = {
  schema_version: "1",
  version: "1",
  status: "REVIEW_REQUIRED" as const,
  updated_at: "2026-12-21",
  provenance_refs: ["registers/governance/ce-formula-viva-20261221.v1.json"],
};

function interpretation(slug: string): InterpretacaoContrato {
  return {
    ...identity,
    canonical_id: `interpretation.${slug}`,
    result_ref: `result.${slug}`,
    rule_refs: [`rule.${slug}.bands`],
    population_ref: `population.${slug}`,
    jurisdiction: "BR",
    limitations: ["Uso consultivo.", "Nao diagnostica.", "Nao substitui avaliacao clinica."],
    evidence_refs: [`vector.${slug}.minimo`, `vector.${slug}.maximo`],
    review_state: "REVIEW_REQUIRED",
    display_message_key: `msg.${slug}.result`,
  };
}

/** InterpretacaoContrato vivo. Nao e release. */
export const interpretationContracts: Record<string, InterpretacaoContrato> = {
  imc: interpretation("imc"),
  gotejamento: interpretation("gotejamento"),
  braden: interpretation("braden"),
  morse: interpretation("morse"),
  apgar: interpretation("apgar"),
  aldrete: interpretation("aldrete"),
  glasgow: interpretation("glasgow"),
  fugulin: interpretation("fugulin"),
  news: interpretation("news"),
  sofa: interpretation("sofa"),
  gasometria: interpretation("gasometria"),
  apache: interpretation("apache"),
};
