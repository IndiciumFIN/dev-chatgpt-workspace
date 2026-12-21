export type FormulaVector = {
  id: string;
  slug: string;
  input: Record<string, number>;
  output: Record<string, number>;
};

export const formulaVectors: FormulaVector[] = [
  { id: "vector.imc.70-170", slug: "imc", input: { peso: 70, altura: 170 }, output: { imc: 24.221453 } },
  { id: "vector.imc.60-160", slug: "imc", input: { peso: 60, altura: 160 }, output: { imc: 23.4375 } },
  { id: "vector.gotejamento.500-4h-20", slug: "gotejamento", input: { volume: 500, horas: 4, minutos: 0, fator: 20 }, output: { mlh: 125, gotas: 42 } },
  { id: "vector.exames.glicose-100", slug: "exames-laboratoriais", input: { exame: 0, valor: 100, sexo: 0 }, output: { situacao: 100 } },
];
