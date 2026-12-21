import type { FormulaContrato } from "@/lib/tools/contracts";

const identity = {
  schema_version: "1",
  version: "1",
  status: "REVIEW_REQUIRED" as const,
  updated_at: "2026-12-21",
  provenance_refs: ["registers/governance/ce-formula-viva-20261221.v1.json"],
};

/** FormulaContrato vivo. Nao e release: a homologacao continua humana. */
export const formulaContracts: Record<string, FormulaContrato> = {
  imc: {
    ...identity,
    canonical_id: "formula.imc",
    expression_ast_ref: "peso / (altura_cm / 100) ^ 2",
    input_field_refs: ["peso", "altura"],
    output_quantity_ref: "imc",
    rounding_mode: "HALF_EVEN",
    rounding_stage: "display",
    calculation_precision: 6,
    display_precision: 1,
    test_vector_refs: ["vector.imc.70-170", "vector.imc.60-160"],
    source_binding_refs: ["metodo.imc"],
  },
  gotejamento: {
    ...identity,
    canonical_id: "formula.gotejamento",
    expression_ast_ref: "mlh = volume / horas; gotas = volume * fator / minutos",
    input_field_refs: ["volume", "horas", "minutos", "fator"],
    output_quantity_ref: "mlh",
    rounding_mode: "HALF_UP",
    rounding_stage: "gotas",
    calculation_precision: 6,
    display_precision: 0,
    test_vector_refs: ["vector.gotejamento.500-4h-20"],
    source_binding_refs: ["metodo.gotejamento"],
  },
  "exames-laboratoriais": {
    ...identity,
    canonical_id: "formula.exames-laboratoriais",
    expression_ast_ref: "comparacao de valor contra faixa de referencia (abaixo/na-faixa/acima)",
    input_field_refs: ["exame", "valor", "sexo"],
    output_quantity_ref: "situacao",
    rounding_mode: "HALF_EVEN",
    rounding_stage: "none",
    calculation_precision: 2,
    display_precision: 0,
    test_vector_refs: ["vector.exames.glicose-100"],
    source_binding_refs: ["metodo.exames-laboratoriais"],
  },
};
