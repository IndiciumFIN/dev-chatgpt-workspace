/**
 * Conector fail-closed para LOINC (Regenstrief).
 * Não baixa a base e não autentica nesta versão candidata.
 * Retorna evidência mesmo na falha.
 *
 * Status: CANDIDATE. Não promove loinc_validator.
 * Download oficial exige cadastro e atribuição obrigatória.
 */

export type LoincLookupResult = {
  code: string;
  found: boolean;
  longName?: string;
  status?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

export async function lookupLoinc(
  code: string,
  context: { workOrderId: string },
): Promise<LoincLookupResult> {
  const normalized = code.trim().toUpperCase();
  const runRef = `run://${context.workOrderId}/loinc/${normalized}`;

  if (!/^\d{1,5}-\d$/.test(normalized) && !/^\d+$/.test(normalized)) {
    return {
      code: normalized,
      found: false,
      evidenceRef: `evidence://loinc/${context.workOrderId}/invalid-code`,
      runRef,
      reason: "invalid-code-format",
    };
  }

  // Fail-closed: base oficial ainda não carregada/licenciada.
  return {
    code: normalized,
    found: false,
    evidenceRef: `evidence://loinc/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded",
  };
}

export function loincValidatorResult(lookup: LoincLookupResult) {
  return {
    id: "loinc_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
