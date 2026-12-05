/** Cliente OPA candidato.
 *  Por padrão retorna fail-closed. Ativação exige configuração de endpoint e revisão independente. */
export interface OpaAdmissionInput {
  workOrderId: string;
  actor: string;
  action: string;
}

export interface OpaAdmissionResult {
  allow: boolean;
  evidence: {
    decisionId: string;
    status: 'FAIL_CLOSED_NO_ENDPOINT' | 'ALLOW' | 'DENY';
    latencyMs?: number;
  };
}

export async function queryOpaAdmission(input: OpaAdmissionInput): Promise<OpaAdmissionResult> {
  // Fail-closed: no operational endpoint is configured.
  return {
    allow: false,
    evidence: {
      decisionId: `local-${Date.now()}`,
      status: 'FAIL_CLOSED_NO_ENDPOINT',
    },
  };
}
