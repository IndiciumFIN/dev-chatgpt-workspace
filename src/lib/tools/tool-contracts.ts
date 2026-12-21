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
  const isCalc = slug === "imc" || slug === "gotejamento" || slug === "gasometria";
  return {
    ...identity,
    canonical_id: `tool.${slug}`,
    tool_kind: isCalc ? "CALCULADORA" : "ESCALA",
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

export const toolContracts: Record<string, ToolContrato> = {
  imc: tool("imc", {
    objetivo: "Calcular o indice de massa corporal.",
    escopo: "Adulto, peso em kg e altura em cm.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio ao calculo. A decisao permanece com a equipe.",
    limitacoes: ["Nao diagnostica.", "Nao substitui avaliacao clinica."],
  }),
  gotejamento: tool("gotejamento", {
    objetivo: "Calcular mL/h e gotas por minuto.",
    escopo: "Volume, tempo e fator de gotejamento.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio ao calculo. Conferir a prescricao.",
    limitacoes: ["Nao programa bomba.", "Nao substitui a prescricao."],
  }),
  braden: tool("braden", {
    objetivo: "Estimar risco de lesao por pressao.",
    escopo: "Seis fatores, escore 6-23.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a prevencao.",
    limitacoes: ["Nao diagnostica."],
  }),
  morse: tool("morse", {
    objetivo: "Estimar risco de queda no adulto hospitalizado.",
    escopo: "Pesos nao sequenciais.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a prevencao de quedas.",
    limitacoes: ["Nao diagnostica."],
  }),
  apgar: tool("apgar", {
    objetivo: "Avaliar vitalidade do recem-nascido.",
    escopo: "Cinco sinais, escore 0-10.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Descricao da condicao.",
    limitacoes: ["Nao decide reanimacao sozinho."],
  }),
  aldrete: tool("aldrete", {
    objetivo: "Avaliar recuperacao pos-anestesica.",
    escopo: "Cinco criterios, escore 0-10.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a decisao de alta.",
    limitacoes: ["Nao autoriza alta."],
  }),
  glasgow: tool("glasgow", {
    objetivo: "Avaliar nivel de consciencia.",
    escopo: "Abertura ocular, resposta verbal e motora. Escore 3-15.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a avaliacao neurologica.",
    limitacoes: ["Nao substitui avaliacao clinica completa."],
  }),
  fugulin: tool("fugulin", {
    objetivo: "Classificar complexidade assistencial.",
    escopo: "Indicadores de cuidado, vigilancia e mobilidade.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio ao dimensionamento.",
    limitacoes: ["Nao substitui protocolo institucional."],
  }),
  news: tool("news", {
    objetivo: "Escore de alerta precoce adulto.",
    escopo: "Parametros vitais. Escore 0-20+.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a deteccao de deterioracao.",
    limitacoes: ["Nao substitui avaliacao clinica."],
  }),
  sofa: tool("sofa", {
    objetivo: "Avaliar disfuncao organica.",
    escopo: "Seis sistemas. Escore 0-24.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a avaliacao em sepse/UTI.",
    limitacoes: ["Nao diagnostica sepse sozinho."],
  }),
  gasometria: tool("gasometria", {
    objetivo: "Interpretar gasometria arterial.",
    escopo: "pH, PaCO2, HCO3 e BE.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a interpretacao. Nao substitui laudo.",
    limitacoes: ["Nao diagnostica."],
  }),
  apache: tool("apache", {
    objetivo: "Avaliar gravidade em UTI.",
    escopo: "APACHE II: fisiologicos + idade + cronicidade.",
    populacao: "Uso consultivo.",
    publico_alvo: "Equipe de enfermagem.",
    contexto_assistencial: "Apoio a avaliacao de gravidade.",
    limitacoes: ["Nao substitui julgamento clinico."],
  }),
};
