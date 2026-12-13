/**
 * Conector fail-closed para CATMAT (Compras.gov.br).
 * Não baixa a base e não autentica nesta versão candidata.
 * Retorna evidência mesmo na falha.
 *
 * Status: CANDIDATE. Não promove catmat_validator.
 */

export type CatmatLookupResult = {
  code: string;
  found: boolean;
  description?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

export async function lookupCatmat(
  code: string,
  context: { workOrderId: string },
): Promise<CatmatLookupResult> {
  const normalized = code.replace(/\D/g, "");
  const runRef = `run://${context.workOrderId}/catmat/${normalized}`;

  if (!normalized || normalized.length < 4) {
    return {
      code: normalized,
      found: false,
      evidenceRef: `evidence://catmat/${context.workOrderId}/invalid-code`,
      runRef,
      reason: "invalid-code-format",
    };
  }

  return {
    code: normalized,
    found: false,
    evidenceRef: `evidence://catmat/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded",
  };
}

export function catmatValidatorResult(lookup: CatmatLookupResult) {
  return {
    id: "catmat_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
