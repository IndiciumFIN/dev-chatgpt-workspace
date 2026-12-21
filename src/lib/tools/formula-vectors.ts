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
  { id: "vector.braden.minimo", slug: "braden", input: { sensorial: 1, umidade: 1, atividade: 1, mobilidade: 1, nutricao: 1, friccao: 1 }, output: { escore: 6 } },
  { id: "vector.braden.maximo", slug: "braden", input: { sensorial: 4, umidade: 4, atividade: 4, mobilidade: 4, nutricao: 4, friccao: 3 }, output: { escore: 23 } },
  { id: "vector.morse.baixo", slug: "morse", input: { quedas: 0, diagnostico: 0, auxilio: 0, venoso: 0, marcha: 0, mental: 0 }, output: { escore: 0 } },
  { id: "vector.morse.alto", slug: "morse", input: { quedas: 25, diagnostico: 15, auxilio: 30, venoso: 20, marcha: 20, mental: 15 }, output: { escore: 125 } },
  { id: "vector.apgar.baixo", slug: "apgar", input: { fc: 0, resp: 0, tonus: 0, reflexo: 0, cor: 0 }, output: { escore: 0 } },
  { id: "vector.apgar.alto", slug: "apgar", input: { fc: 2, resp: 2, tonus: 2, reflexo: 2, cor: 2 }, output: { escore: 10 } },
  { id: "vector.aldrete.minimo", slug: "aldrete", input: { atividade: 0, respiracao: 0, circulacao: 0, consciencia: 0, saturacao: 0 }, output: { escore: 0 } },
  { id: "vector.aldrete.maximo", slug: "aldrete", input: { atividade: 2, respiracao: 2, circulacao: 2, consciencia: 2, saturacao: 2 }, output: { escore: 10 } },
  { id: "vector.exames.glicose-100", slug: "exames-laboratoriais", input: { exame: 0, valor: 100, sexo: 0 }, output: { situacao: 100 } },
];
