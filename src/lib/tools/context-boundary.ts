/** Contexto do atendimento. Não é autoridade clínica e não sai do navegador. */
export const CONTEXT_FIELDS = ["nome", "idade", "setor", "data"] as const;
export type ContextField = (typeof CONTEXT_FIELDS)[number];

export const contextClassification = {
  classification: "INTERNAL_CONFIG",
  bound: true,
  clinicalAuthority: false,
  persistedOnServer: false,
  legalBasis: "LGPD: dado de contexto local, não tratado como claim clínico",
} as const;

export function isContextField(id: string): id is ContextField {
  return (CONTEXT_FIELDS as readonly string[]).includes(id);
}
