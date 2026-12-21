export type FormulaVector = {
  id: string;
  slug: string;
  input: Record<string, number>;
  output: Record<string, number>;
};

function minMax(slug: string, count: number, minVal = 0, maxVal = 2): FormulaVector[] {
  const min: Record<string, number> = {};
  const max: Record<string, number> = {};
  for (let i = 1; i <= count; i++) {
    min[`c${i}`] = minVal;
    max[`c${i}`] = maxVal;
  }
  return [
    { id: `vector.${slug}.minimo`, slug, input: min, output: { escore: minVal * count } },
    { id: `vector.${slug}.maximo`, slug, input: max, output: { escore: maxVal * count } },
  ];
}

export const formulaVectors: FormulaVector[] = [
  { id: "vector.imc.70-170", slug: "imc", input: { peso: 70, altura: 170 }, output: { imc: 24.221453 } },
  { id: "vector.gotejamento.500-4h-20", slug: "gotejamento", input: { volume: 500, horas: 4, minutos: 0, fator: 20 }, output: { mlh: 125, gotas: 42 } },
  { id: "vector.gasometria.normal", slug: "gasometria", input: { ph: 7.40, paco2: 40, hco3: 24, be: 0 }, output: { interpretacao: 0 } },
  ...minMax("braden", 6),
  ...minMax("morse", 6),
  ...minMax("apgar", 5),
  ...minMax("aldrete", 5),
  ...minMax("glasgow", 3),
  ...minMax("fugulin", 3),
  ...minMax("news", 6),
  ...minMax("sofa", 6),
  ...minMax("apache", 3),
  ...minMax("barthel", 9),
  ...minMax("berg", 14),
  ...minMax("cam", 4),
  ...minMax("curb-65", 5),
  ...minMax("downton", 5),
  ...minMax("elpo", 5),
  ...minMax("fast", 4),
  ...minMax("flacc", 5),
  ...minMax("four", 4),
  ...minMax("gds", 15),
  ...minMax("norton", 5),
  ...minMax("pews", 3),
  ...minMax("qsofa", 3),
  ...minMax("richmond", 2),
  ...minMax("silverman", 5),
  ...minMax("asa", 1),
  ...minMax("balancohidrico", 2),
  ...minMax("ballard", 6),
  ...minMax("bishop", 5),
  ...minMax("bps", 3),
  ...minMax("capurro", 5),
  ...minMax("cincinnati", 3),
  ...minMax("cries", 5),
  ...minMax("gosnell", 5),
  ...minMax("hamilton", 14),
  ...minMax("hendrich", 8),
  ...minMax("humpty", 7),
  ...minMax("johns", 5),
  ...minMax("jouvet", 4),
  ...minMax("katz", 6),
  ...minMax("lachs", 5),
  ...minMax("lanss", 5),
  ...minMax("lawton", 8),
  ...minMax("manchester", 5),
  ...minMax("meem", 11),
  ...minMax("meows", 6),
  ...minMax("moca", 8),
  ...minMax("nihss", 11),
  ...minMax("nips", 6),
  ...minMax("ofras", 5),
  ...minMax("painad", 5),
  ...minMax("pelod", 5),
  ...minMax("perroca", 5),
  ...minMax("prism", 5),
  ...minMax("ramsay", 1),
  ...minMax("saps", 5),
  ...minMax("tinetti", 2),
  ...minMax("zarit", 22),
  ...minMax("insulina", 2),
  ...minMax("medicamentos", 3),
  ...minMax("dimensionamento", 4),
];
