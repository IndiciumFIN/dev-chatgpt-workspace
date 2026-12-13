/** Cliente OPA candidato com HTTP real, timeout e fail-closed.
 *  Endpoint deve ser HTTPS e de origem controlada. Sem endpoint ou em erro retorna fail-closed. */
export interface OpaAdmissionInput {
  workOrderId: string;
  actor: string;
  action: string;
}

export interface OpaAdmissionResult {
  allow: boolean;
  evidence: {
    decisionId: string;
    status: 'FAIL_CLOSED_NO_ENDPOINT' | 'FAIL_CLOSED_INVALID_ENDPOINT' | 'FAIL_CLOSED_TIMEOUT' | 'FAIL_CLOSED_ERROR' | 'ALLOW' | 'DENY';
    latencyMs?: number;
  };
}

const DEFAULT_TIMEOUT_MS = 200;
const ALLOWED_HOST_SUFFIX = '.opa.internal';

function isAllowedEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && (url.hostname.endsWith(ALLOWED_HOST_SUFFIX) || url.hostname === 'localhost');
  } catch {
    return false;
  }
}

export async function queryOpaAdmission(
  input: OpaAdmissionInput,
  endpoint?: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<OpaAdmissionResult> {
  if (!endpoint) {
    return { allow: false, evidence: { decisionId: 'none', status: 'FAIL_CLOSED_NO_ENDPOINT' } };
  }
  if (!isAllowedEndpoint(endpoint)) {
    return { allow: false, evidence: { decisionId: 'none', status: 'FAIL_CLOSED_INVALID_ENDPOINT' } };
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
    const body = await response.json() as { result?: { allow?: boolean; decision_id?: string } };
    clearTimeout(timer);
    if (!response.ok || !body.result?.decision_id) {
      return {
        allow: false,
        evidence: { decisionId: 'none', status: 'FAIL_CLOSED_ERROR', latencyMs: Date.now() - started },
      };
    }
    const allow = body.result.allow === true;
    return {
      allow,
      evidence: {
        decisionId: body.result.decision_id,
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
        decisionId: 'none',
        status: aborted ? 'FAIL_CLOSED_TIMEOUT' : 'FAIL_CLOSED_ERROR',
        latencyMs: Date.now() - started,
      },
    };
  }
}
