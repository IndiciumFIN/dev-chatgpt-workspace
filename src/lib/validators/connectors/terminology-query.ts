/** Interface candidata de consulta terminológica.
 *  Por padrão retorna fail-closed. Substituição por lookup real exige revisão independente. */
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
  // Fail-closed: no real source is loaded yet.
  return {
    passed: false,
    evidence: {
      sourceId: input.sourceId,
      code: input.code,
      status: 'FAIL_CLOSED_NO_SOURCE',
    },
  };
}
