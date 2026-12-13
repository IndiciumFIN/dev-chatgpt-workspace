/** Consulta terminológica candidata.
 *  Fail-closed até que um snapshot oficial seja carregado e revisado.
 *  Não duplica terminology-sources.v1.json; este módulo é apenas a interface de consulta. */
export interface TerminologyQueryInput {
  sourceId: string;
  code: string;
}

export interface TerminologyQueryResult {
  passed: boolean;
  evidence: {
    sourceId: string;
    code: string;
    status: 'FAIL_CLOSED_NO_SOURCE' | 'MATCH' | 'NO_MATCH';
    sha256?: string;
    version?: string;
  };
}

export async function queryTerminology(input: TerminologyQueryInput): Promise<TerminologyQueryResult> {
  // Real lookup requires a loaded snapshot with verified SHA-256 and independent review.
  // Until then the function fails closed.
  return {
    passed: false,
    evidence: {
      sourceId: input.sourceId,
      code: input.code,
      status: 'FAIL_CLOSED_NO_SOURCE',
    },
  };
}
