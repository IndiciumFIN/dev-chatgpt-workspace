/**
 * Conector fail-closed para CID-10 (OMS / DATASUS).
 * Não baixa a base e não autentica nesta versão candidata.
 * Retorna evidência mesmo na falha.
 *
 * Status: CANDIDATE. Não promove cid10_validator.
 * Licença DATASUS ainda requer confirmação explícita.
 */

export type Cid10LookupResult = {
  code: string;
  found: boolean;
  description?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

export async function lookupCid10(
  code: string,
  context: { workOrderId: string },
): Promise<Cid10LookupResult> {
  const normalized = code.trim().toUpperCase().replace(/\./g, "");
  const runRef = `run://${context.workOrderId}/cid10/${normalized}`;

  if (!/^[A-Z]\d{2}(\d{0,2})?$/.test(normalized)) {
    return {
      code: normalized,
      found: false,
      evidenceRef: `evidence://cid10/${context.workOrderId}/invalid-code`,
      runRef,
      reason: "invalid-code-format",
    };
  }

  return {
    code: normalized,
    found: false,
    evidenceRef: `evidence://cid10/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded",
  };
}

export function cid10ValidatorResult(lookup: Cid10LookupResult) {
  return {
    id: "cid10_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
