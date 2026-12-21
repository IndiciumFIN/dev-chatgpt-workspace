/** Pendência de licença do titular. Não bloqueia a plataforma nem o cálculo numérico. Não é release clínico. */
export function isClinicalRightsHeld(slug: string): boolean {
  return slug === "braden" || slug === "morse";
}
