import type { Band } from "@/lib/tools/types";

/** Snapshot legado para revisão, sem autoridade clínica ou alteração do runtime. */
export const candidateClinicalBands: Record<string, Band[]> = {
  braden: [
    { min: 6, max: 9, label: "Risco muito alto", tone: "danger", note: "Reavalie com frequência e acione o protocolo institucional de prevenção.", nanda: ["Risco de lesão por pressão", "Mobilidade física prejudicada"] },
    { min: 10, max: 12, label: "Risco alto", tone: "danger", note: "Intensifique mudança de decúbito, proteção de proeminências e revisão da umidade.", nanda: ["Risco de lesão por pressão", "Integridade da pele prejudicada"] },
    { min: 13, max: 14, label: "Risco moderado", tone: "warn", note: "Mantenha o plano de prevenção e reavalie se o quadro mudar.", nanda: ["Risco de lesão por pressão"] },
    { min: 15, max: 18, label: "Risco baixo", tone: "info", note: "Risco presente, porém menor. Continue a inspeção da pele.", nanda: ["Risco de lesão por pressão"] },
    { min: 19, max: 23, label: "Sem risco", tone: "ok", note: "Sem risco pela Braden neste momento. Reavalie se houver piora clínica.", nanda: [] },
  ],
  morse: [
    { min: 0, max: 24, label: "Risco baixo", tone: "ok", note: "Mantenha as precauções básicas de queda.", nanda: [] },
    { min: 25, max: 44, label: "Risco médio", tone: "warn", note: "Reforce orientação, campainha ao alcance e ambiente livre.", nanda: ["Risco de queda"] },
    { min: 45, max: 125, label: "Risco alto", tone: "danger", note: "Aplique o protocolo institucional de alto risco de queda.", nanda: ["Risco de queda", "Mobilidade física prejudicada"] },
  ],
  imc: [
    { min: 0, max: 18.49, label: "Baixo peso", tone: "info", note: "Abaixo de 18,5 kg/m². Interprete junto com a avaliação clínica.", nanda: [] },
    { min: 18.5, max: 24.99, label: "Adequado", tone: "ok", note: "Faixa de 18,5 a 24,9 kg/m² para o adulto.", nanda: [] },
    { min: 25, max: 29.99, label: "Sobrepeso", tone: "warn", note: "Faixa de 25 a 29,9 kg/m².", nanda: [] },
    { min: 30, max: 34.99, label: "Obesidade I", tone: "warn", note: "Faixa de 30 a 34,9 kg/m².", nanda: [] },
    { min: 35, max: 39.99, label: "Obesidade II", tone: "danger", note: "Faixa de 35 a 39,9 kg/m².", nanda: [] },
    { min: 40, max: 200, label: "Obesidade III", tone: "danger", note: "Igual ou acima de 40 kg/m².", nanda: [] },
  ],
};
export const candidateClinicalBandMetadata = {
  status: "HOLD_HUMAN",
  md_gate: "CLOSED",
  source_ref: "src/lib/tools/catalog.ts@93ff94a3df8ceed454868b9e70a7f7666d365fe9",
  modes: { braden: "inclusive", morse: "inclusive", imc: "continuous_legacy" },
  glasgow: "HOLD_NO_SOURCE_IN_CATALOG",
} as const;
