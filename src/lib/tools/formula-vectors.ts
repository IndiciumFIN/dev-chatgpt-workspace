export type FormulaVector = {
  id: string;
  slug: string;
  input: Record<string, number>;
  output: Record<string, number>;
};

function minMax(slug: string, fields: string[], minVal = 0, maxVal = 2): FormulaVector[] {
  const min: Record<string, number> = {};
  const max: Record<string, number> = {};
  for (const f of fields) {
    min[f] = minVal;
    max[f] = maxVal;
  }
  return [
    { id: `vector.${slug}.minimo`, slug, input: min, output: { escore: minVal * fields.length } },
    { id: `vector.${slug}.maximo`, slug, input: max, output: { escore: maxVal * fields.length } },
  ];
}

export const formulaVectors: FormulaVector[] = [
  { id: "vector.imc.70-170", slug: "imc", input: { peso: 70, altura: 170 }, output: { imc: 24.221453 } },
  { id: "vector.gotejamento.500-4h-20", slug: "gotejamento", input: { volume: 500, horas: 4, minutos: 0, fator: 20 }, output: { mlh: 125, gotas: 42 } },
  ...minMax("barthel", ["alimentacao", "banho", "vestir", "intestino", "bexiga", "toalete", "transferencia", "mobilidade", "escadas"], 0, 10),
  ...minMax("berg", ["sentar", "levantar", "transferir", "ficar", "olhos", "alcancar", "pegar", "virar", "pes", "um-pe", "passo", "olhar", "alcancar-frente", "sentar-chao"], 0, 4),
  ...minMax("cam", ["inicio", "desatencao", "pensamento", "consciencia"], 0, 1),
  ...minMax("curb-65", ["confusao", "ureia", "fr", "pa", "idade"], 0, 1),
  ...minMax("downton", ["quedas", "medicacao", "deficits", "mental", "deambulacao"], 0, 1),
  ...minMax("elpo", ["idade", "imc", "posicao", "tempo", "tipo"], 0, 3),
  ...minMax("fast", ["face", "braco", "fala", "tempo"], 0, 1),
  ...minMax("flacc", ["face", "pernas", "atividade", "choro", "consolabilidade"], 0, 2),
  ...minMax("four", ["ocular", "motora", "tronco", "respiracao"], 0, 4),
  ...minMax("gds", Array.from({ length: 15 }, (_, i) => `item${i + 1}`), 0, 1),
  ...minMax("norton", ["fisico", "mental", "atividade", "mobilidade", "incontinencia"], 1, 4),
  ...minMax("pews", ["comportamento", "cardiovascular", "respiratorio"], 0, 3),
  ...minMax("qsofa", ["pa", "fr", "consciencia"], 0, 1),
  ...minMax("richmond", ["agitacao", "sedacao"], -5, 4),
  ...minMax("silverman", ["torax", "retracao", "gemido", "batimento", "cianose"], 0, 2),
];
