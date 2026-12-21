import type { FormulaContrato } from "@/lib/tools/contracts";

const identity = {
  schema_version: "1",
  version: "1",
  status: "REVIEW_REQUIRED" as const,
  updated_at: "2026-12-21",
  provenance_refs: ["registers/governance/ce-formula-viva-20261221.v1.json"],
};

function scale(slug: string, fields: string[], min = 0, max = 100): FormulaContrato {
  return {
    ...identity,
    canonical_id: `formula.${slug}`,
    expression_ast_ref: `soma dos criterios de ${slug}`,
    input_field_refs: fields,
    output_quantity_ref: "escore",
    rounding_mode: "HALF_EVEN",
    rounding_stage: "none",
    calculation_precision: 0,
    display_precision: 0,
    test_vector_refs: [`vector.${slug}.minimo`, `vector.${slug}.maximo`],
    source_binding_refs: [`metodo.${slug}`],
  };
}

export const formulaContracts: Record<string, FormulaContrato> = {
  // lote anterior (resumido para o PR)
  imc: { ...identity, canonical_id: "formula.imc", expression_ast_ref: "peso / (altura_cm / 100) ^ 2", input_field_refs: ["peso", "altura"], output_quantity_ref: "imc", rounding_mode: "HALF_EVEN", rounding_stage: "display", calculation_precision: 6, display_precision: 1, test_vector_refs: ["vector.imc.70-170"], source_binding_refs: ["metodo.imc"] },
  gotejamento: { ...identity, canonical_id: "formula.gotejamento", expression_ast_ref: "mlh = volume / horas", input_field_refs: ["volume", "horas", "minutos", "fator"], output_quantity_ref: "mlh", rounding_mode: "HALF_UP", rounding_stage: "gotas", calculation_precision: 6, display_precision: 0, test_vector_refs: ["vector.gotejamento.500-4h-20"], source_binding_refs: ["metodo.gotejamento"] },
  // novo lote
  barthel: scale("barthel", ["alimentacao", "banho", "vestir", "intestino", "bexiga", "toalete", "transferencia", "mobilidade", "escadas"]),
  berg: scale("berg", ["sentar", "levantar", "transferir", "ficar", "olhos", "alcancar", "pegar", "virar", "pes", "um-pe", "passo", "olhar", "alcancar-frente", "sentar-chao"]),
  cam: scale("cam", ["inicio", "desatencao", "pensamento", "consciencia"]),
  "curb-65": scale("curb-65", ["confusao", "ureia", "fr", "pa", "idade"]),
  downton: scale("downton", ["quedas", "medicacao", "deficits", "mental", "deambulacao"]),
  elpo: scale("elpo", ["idade", "imc", "posicao", "tempo", "tipo"]),
  fast: scale("fast", ["face", "braco", "fala", "tempo"]),
  flacc: scale("flacc", ["face", "pernas", "atividade", "choro", "consolabilidade"]),
  four: scale("four", ["ocular", "motora", "tronco", "respiracao"]),
  gds: scale("gds", Array.from({ length: 15 }, (_, i) => `item${i + 1}`)),
  norton: scale("norton", ["fisico", "mental", "atividade", "mobilidade", "incontinencia"]),
  pews: scale("pews", ["comportamento", "cardiovascular", "respiratorio"]),
  qsofa: scale("qsofa", ["pa", "fr", "consciencia"]),
  richmond: scale("richmond", ["agitacao", "sedacao"]),
  silverman: scale("silverman", ["torax", "retracao", "gemido", "batimento", "cianose"]),
};
