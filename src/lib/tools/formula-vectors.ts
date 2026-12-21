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

const specs: [string, number][] = [
  ["asa", 1], ["balancohidrico", 2], ["ballard", 6], ["bishop", 5], ["bps", 3],
  ["capurro", 5], ["cincinnati", 3], ["cries", 5], ["gosnell", 5], ["hamilton", 14],
  ["hendrich", 8], ["humpty", 7], ["johns", 5], ["jouvet", 4], ["katz", 6],
  ["lachs", 5], ["lanss", 5], ["lawton", 8], ["manchester", 5], ["meem", 11],
  ["meows", 6], ["moca", 8], ["nihss", 11], ["nips", 6], ["ofras", 5],
  ["painad", 5], ["pelod", 5], ["perroca", 5], ["prism", 5], ["ramsay", 1],
  ["saps", 5], ["tinetti", 2], ["zarit", 22], ["insulina", 2], ["medicamentos", 3],
  ["dimensionamento", 4],
];

export const formulaVectors: FormulaVector[] = specs.flatMap(([slug, count]) => minMax(slug, count));
