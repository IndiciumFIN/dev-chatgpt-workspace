import type { FormulaContrato } from "@/lib/tools/contracts";

const identity = {
  schema_version: "1",
  version: "1",
  status: "REVIEW_REQUIRED" as const,
  updated_at: "2026-12-21",
  provenance_refs: ["registers/governance/ce-formula-viva-20261221.v1.json"],
};

function scale(slug: string, fieldCount = 5): FormulaContrato {
  const fields = Array.from({ length: fieldCount }, (_, i) => `c${i + 1}`);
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
  asa: scale("asa", 1),
  balancohidrico: scale("balancohidrico", 2),
  ballard: scale("ballard", 6),
  bishop: scale("bishop", 5),
  bps: scale("bps", 3),
  capurro: scale("capurro", 5),
  cincinnati: scale("cincinnati", 3),
  cries: scale("cries", 5),
  gosnell: scale("gosnell", 5),
  hamilton: scale("hamilton", 14),
  hendrich: scale("hendrich", 8),
  humpty: scale("humpty", 7),
  johns: scale("johns", 5),
  jouvet: scale("jouvet", 4),
  katz: scale("katz", 6),
  lachs: scale("lachs", 5),
  lanss: scale("lanss", 5),
  lawton: scale("lawton", 8),
  manchester: scale("manchester", 5),
  meem: scale("meem", 11),
  meows: scale("meows", 6),
  moca: scale("moca", 8),
  nihss: scale("nihss", 11),
  nips: scale("nips", 6),
  ofras: scale("ofras", 5),
  painad: scale("painad", 5),
  pelod: scale("pelod", 5),
  perroca: scale("perroca", 5),
  prism: scale("prism", 5),
  ramsay: scale("ramsay", 1),
  saps: scale("saps", 5),
  tinetti: scale("tinetti", 2),
  zarit: scale("zarit", 22),
  insulina: scale("insulina", 2),
  medicamentos: scale("medicamentos", 3),
  dimensionamento: scale("dimensionamento", 4),
};
