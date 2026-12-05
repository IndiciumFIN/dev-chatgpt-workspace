/**
 * Conector fail-closed para NCM (Siscomex).
 * Não baixa a base completa. Não grava no banco remoto.
 * Retorna evidência mesmo quando falha.
 *
 * Status: CANDIDATE. Não promove ncm_validator para EXECUTED_VALIDATOR_IDS.
 */

export type NcmLookupResult = {
  code: string;
  found: boolean;
  description?: string;
  validFrom?: string;
  validTo?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

const NCM_ENDPOINT = "https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json";

export async function lookupNcm(
  code: string,
  context: { workOrderId: string },
): Promise<NcmLookupResult> {
  const normalized = code.replace(/\D/g, "");
  const runRef = `run://${context.workOrderId}/ncm/${normalized}`;

  if (!normalized || normalized.length < 2) {
    return {
      code: normalized,
      found: false,
      evidenceRef: `evidence://ncm/${context.workOrderId}/invalid-code`,
      runRef,
      reason: "invalid-code-format",
    };
  }

  // Fail-closed: não consulta a base completa nesta versão candidata.
  // Substituir por busca real contra terminology.concepts após carga homologada.
  return {
    code: normalized,
    found: false,
    evidenceRef: `evidence://ncm/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded",
  };
}

export function ncmValidatorResult(lookup: NcmLookupResult) {
  return {
    id: "ncm_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
