/**
 * Conector fail-closed para CVX (CDC).
 * Não baixa a base e não autentica nesta versão candidata.
 * Retorna evidência mesmo na falha.
 *
 * Status: CANDIDATE. Não promove cvx_validator.
 */

export type CvxLookupResult = {
  code: string;
  found: boolean;
  shortDescription?: string;
  status?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

export async function lookupCvx(
  code: string,
  context: { workOrderId: string },
): Promise<CvxLookupResult> {
  const normalized = code.trim();
  const runRef = `run://${context.workOrderId}/cvx/${normalized}`;

  if (!/^\d{1,3}$/.test(normalized)) {
    return {
      code: normalized,
      found: false,
      evidenceRef: `evidence://cvx/${context.workOrderId}/invalid-code`,
      runRef,
      reason: "invalid-code-format",
    };
  }

  return {
    code: normalized,
    found: false,
    evidenceRef: `evidence://cvx/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded",
  };
}

export function cvxValidatorResult(lookup: CvxLookupResult) {
  return {
    id: "cvx_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
