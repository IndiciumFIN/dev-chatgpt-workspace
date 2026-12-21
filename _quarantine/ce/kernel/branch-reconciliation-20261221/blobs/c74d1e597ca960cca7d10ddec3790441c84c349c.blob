export type FormulaVector = {
  id: string;
  slug: string;
  input: Record<string, number>;
  output: Record<string, number>;
};

export const formulaVectors: FormulaVector[] = [
  { id: "vector.imc.70-170", slug: "imc", input: { peso: 70, altura: 170 }, output: { imc: 24.221453 } },
  { id: "vector.gotejamento.500-4h-20", slug: "gotejamento", input: { volume: 500, horas: 4, minutos: 0, fator: 20 }, output: { mlh: 125, gotas: 42 } },
  { id: "vector.braden.minimo", slug: "braden", input: { sensorial: 1, umidade: 1, atividade: 1, mobilidade: 1, nutricao: 1, friccao: 1 }, output: { escore: 6 } },
  { id: "vector.braden.maximo", slug: "braden", input: { sensorial: 4, umidade: 4, atividade: 4, mobilidade: 4, nutricao: 4, friccao: 3 }, output: { escore: 23 } },
  { id: "vector.morse.baixo", slug: "morse", input: { quedas: 0, diagnostico: 0, auxilio: 0, venoso: 0, marcha: 0, mental: 0 }, output: { escore: 0 } },
  { id: "vector.morse.alto", slug: "morse", input: { quedas: 25, diagnostico: 15, auxilio: 30, venoso: 20, marcha: 20, mental: 15 }, output: { escore: 125 } },
  { id: "vector.apgar.baixo", slug: "apgar", input: { fc: 0, resp: 0, tonus: 0, reflexo: 0, cor: 0 }, output: { escore: 0 } },
  { id: "vector.apgar.alto", slug: "apgar", input: { fc: 2, resp: 2, tonus: 2, reflexo: 2, cor: 2 }, output: { escore: 10 } },
  { id: "vector.aldrete.minimo", slug: "aldrete", input: { atividade: 0, respiracao: 0, circulacao: 0, consciencia: 0, saturacao: 0 }, output: { escore: 0 } },
  { id: "vector.aldrete.maximo", slug: "aldrete", input: { atividade: 2, respiracao: 2, circulacao: 2, consciencia: 2, saturacao: 2 }, output: { escore: 10 } },
  { id: "vector.glasgow.minimo", slug: "glasgow", input: { ocular: 1, verbal: 1, motora: 1 }, output: { escore: 3 } },
  { id: "vector.glasgow.maximo", slug: "glasgow", input: { ocular: 4, verbal: 5, motora: 6 }, output: { escore: 15 } },
  { id: "vector.fugulin.minimo", slug: "fugulin", input: { cuidado: 1, vigilancia: 1, mobilidade: 1 }, output: { escore: 3 } },
  { id: "vector.fugulin.maximo", slug: "fugulin", input: { cuidado: 4, vigilancia: 4, mobilidade: 4 }, output: { escore: 12 } },
  { id: "vector.news.minimo", slug: "news", input: { fr: 0, spo2: 0, pa: 0, fc: 0, consciencia: 0, temperatura: 0 }, output: { escore: 0 } },
  { id: "vector.news.alto", slug: "news", input: { fr: 3, spo2: 3, pa: 3, fc: 3, consciencia: 3, temperatura: 3 }, output: { escore: 18 } },
  { id: "vector.sofa.minimo", slug: "sofa", input: { respiratorio: 0, coagulacao: 0, hepatico: 0, cardiovascular: 0, neurologico: 0, renal: 0 }, output: { escore: 0 } },
  { id: "vector.sofa.maximo", slug: "sofa", input: { respiratorio: 4, coagulacao: 4, hepatico: 4, cardiovascular: 4, neurologico: 4, renal: 4 }, output: { escore: 24 } },
  { id: "vector.gasometria.normal", slug: "gasometria", input: { ph: 7.40, paco2: 40, hco3: 24, be: 0 }, output: { interpretacao: 0 } },
  { id: "vector.apache.minimo", slug: "apache", input: { fisiologicos: 0, idade: 0, cronicidade: 0 }, output: { escore: 0 } },
  { id: "vector.apache.alto", slug: "apache", input: { fisiologicos: 30, idade: 6, cronicidade: 5 }, output: { escore: 41 } },
];
