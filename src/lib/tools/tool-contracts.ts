import type { ToolContrato } from "@/lib/tools/contracts";
import { formulaContracts } from "@/lib/tools/formula-contracts";

const identity = {
  schema_version: "1",
  version: "1",
  status: "REVIEW_REQUIRED" as const,
  updated_at: "2026-12-21",
  provenance_refs: ["registers/governance/ce-formula-viva-20261221.v1.json"],
};

type Slug = keyof typeof formulaContracts;

const calculators = new Set(["imc", "gotejamento", "gasometria", "balancohidrico", "insulina", "medicamentos", "dimensionamento"]);

function tool(slug: Slug): ToolContrato {
  const formula = formulaContracts[slug];
  return {
    ...identity,
    canonical_id: `tool.${slug}`,
    tool_kind: calculators.has(slug) ? "CALCULADORA" : "ESCALA",
    input_bindings: formula.input_field_refs,
    engine_ref: `formulas.${slug}`,
    result_schema_ref: `result.${slug}`,
    privacy_profile: "NO_PATIENT_PERSISTENCE",
    safety_profile: "CONSULTIVE_NOT_DIAGNOSTIC",
    test_vector_refs: formula.test_vector_refs,
    release_gate: "HOLD_HUMAN",
    source_ids: formula.source_binding_refs,
    authority_binding_refs: formula.source_binding_refs,
    field_definition_refs: formula.input_field_refs,
    formula_ref: formula.canonical_id,
    rule_refs: [],
    interpretation_ref: `interpretation.${slug}`,
    result_ref: `result.${slug}`,
    component_refs: [`component.${slug}`],
    about_tool: {
      objetivo: `Ferramenta ${slug} — uso consultivo.`,
      escopo: "Uso consultivo.",
      populacao: "Uso consultivo.",
      publico_alvo: "Equipe de enfermagem.",
      contexto_assistencial: "Apoio a avaliacao. A decisao permanece com a equipe.",
      limitacoes: ["Nao diagnostica.", "Nao substitui avaliacao clinica."],
    },
    required_fields: formula.input_field_refs,
    conditional_fields: [],
    visibility: {
      interno: ["nome", "idade", "setor", "data"],
      sempre: formula.input_field_refs,
      sob_demanda: [],
      regulatorio: ["disclaimer"],
      nunca_para_targeting: ["nome"],
    },
    evidence_refs: formula.test_vector_refs,
    patient_safety: { certs: [], goals: ["consulta", "nao diagnostica"] },
    seo_profile_ref: `seo.${slug}`,
    i18n_profile_ref: "i18n.pt-BR",
    analytics_profile_ref: "analytics.excluded",
  };
}

export const toolContracts: Record<string, ToolContrato> = Object.fromEntries(
  Object.keys(formulaContracts).map((slug) => [slug, tool(slug as Slug)])
);
