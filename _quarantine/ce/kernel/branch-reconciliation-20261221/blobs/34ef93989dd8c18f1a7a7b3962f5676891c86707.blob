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

function tool(slug: Slug, about: ToolContrato["about_tool"]): ToolContrato {
  const formula = formulaContracts[slug];
  return {
    ...identity,
    canonical_id: `tool.${slug}`,
    tool_kind: slug === "imc" || slug === "gotejamento" ? "CALCULADORA" : "ESCALA",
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
    about_tool: about,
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

const about = (objetivo: string): ToolContrato["about_tool"] => ({
  objetivo,
  escopo: "Uso consultivo.",
  populacao: "Uso consultivo.",
  publico_alvo: "Equipe de enfermagem.",
  contexto_assistencial: "Apoio a avaliacao. A decisao permanece com a equipe.",
  limitacoes: ["Nao diagnostica.", "Nao substitui avaliacao clinica."],
});

export const toolContracts: Record<string, ToolContrato> = {
  imc: tool("imc", about("Calcular IMC.")),
  gotejamento: tool("gotejamento", about("Calcular gotejamento.")),
  barthel: tool("barthel", about("Avaliar dependencia funcional (Barthel).")),
  berg: tool("berg", about("Avaliar equilibrio (Berg).")),
  cam: tool("cam", about("Avaliar delirium (CAM-ICU).")),
  "curb-65": tool("curb-65", about("Avaliar gravidade de pneumonia (CURB-65).")),
  downton: tool("downton", about("Avaliar risco de queda em idosos (Downton).")),
  elpo: tool("elpo", about("Avaliar risco de lesao por pressao em bloco (ELPO).")),
  fast: tool("fast", about("Avaliar risco de AVE (FAST).")),
  flacc: tool("flacc", about("Avaliar dor em crianca nao verbal (FLACC).")),
  four: tool("four", about("Avaliar consciencia (FOUR).")),
  gds: tool("gds", about("Rastrear depressao geriatrica (GDS).")),
  norton: tool("norton", about("Avaliar risco de lesao por pressao (Norton).")),
  pews: tool("pews", about("Alerta clinico precoce pediatrico (PEWS).")),
  qsofa: tool("qsofa", about("Triagem rapida de sepse (qSOFA).")),
  richmond: tool("richmond", about("Avaliar sedacao e agitacao (Richmond/RASS).")),
  silverman: tool("silverman", about("Avaliar desconforto respiratorio em RN (Silverman).")),
};
