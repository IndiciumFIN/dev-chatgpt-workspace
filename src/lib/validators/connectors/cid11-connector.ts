/**
 * Conector fail-closed para CID-11 (OMS ICD API).
 * Não autentica e não consulta a API nesta versão candidata.
 * Retorna evidência mesmo na falha.
 *
 * Status: CANDIDATE. Não promove cid11_validator.
 * Requer OAuth2 client credentials quando for ativado.
 */

export type Cid11LookupResult = {
  code: string;
  found: boolean;
  title?: string;
  release?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

const ICD_API_BASE = "https://id.who.int";

export async function lookupCid11(
  code: string,
  context: { workOrderId: string },
): Promise<Cid11LookupResult> {
  const normalized = code.trim().toUpperCase();
  const runRef = `run://${context.workOrderId}/cid11/${normalized}`;

  if (!normalized || normalized.length < 1) {
    return {
      code: normalized,
      found: false,
      evidenceRef: `evidence://cid11/${context.workOrderId}/invalid-code`,
      runRef,
      reason: "invalid-code-format",
    };
  }

  // Fail-closed: API exige OAuth2 e fonte ainda não carregada/licenciada.
  return {
    code: normalized,
    found: false,
    evidenceRef: `evidence://cid11/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded-oauth-required",
  };
}

export function cid11ValidatorResult(lookup: Cid11LookupResult) {
  return {
    id: "cid11_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
