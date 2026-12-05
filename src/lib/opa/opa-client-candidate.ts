/** Cliente OPA candidato com HTTP real, timeout e fail-closed.
 *  Endpoint deve ser configurado. Sem endpoint ou em caso de erro retorna fail-closed. */
export interface OpaAdmissionInput {
  workOrderId: string;
  actor: string;
  action: string;
}

export interface OpaAdmissionResult {
  allow: boolean;
  evidence: {
    decisionId: string;
    status: 'FAIL_CLOSED_NO_ENDPOINT' | 'FAIL_CLOSED_TIMEOUT' | 'FAIL_CLOSED_ERROR' | 'ALLOW' | 'DENY';
    latencyMs?: number;
  };
}

const DEFAULT_TIMEOUT_MS = 200;

export async function queryOpaAdmission(
  input: OpaAdmissionInput,
  endpoint?: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<OpaAdmissionResult> {
  if (!endpoint) {
    return {
      allow: false,
      evidence: { decisionId: `local-${Date.now()}`, status: 'FAIL_CLOSED_NO_ENDPOINT' },
    };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ input }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      return {
        allow: false,
        evidence: { decisionId: `http-${response.status}`, status: 'FAIL_CLOSED_ERROR', latencyMs: Date.now() - started },
      };
    }
    const body = await response.json() as { result?: { allow?: boolean; decision_id?: string } };
    const allow = body.result?.allow === true;
    return {
      allow,
      evidence: {
        decisionId: body.result?.decision_id ?? `opa-${Date.now()}`,
        status: allow ? 'ALLOW' : 'DENY',
        latencyMs: Date.now() - started,
      },
    };
  } catch (err) {
    clearTimeout(timer);
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      allow: false,
      evidence: {
        decisionId: `error-${Date.now()}`,
        status: aborted ? 'FAIL_CLOSED_TIMEOUT' : 'FAIL_CLOSED_ERROR',
        latencyMs: Date.now() - started,
      },
    };
  }
}
