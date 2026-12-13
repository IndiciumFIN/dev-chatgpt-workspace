/** BL-012: governed admission contract that composes existing controls with OPA.
 *  Does not replace kernel-admit.ts. Candidate only. */
import type { OpaAdmissionResult } from "@/lib/opa/opa-client-candidate";

export type AdmissionInput = {
  workOrderId: string;
  actor: string;
  action: string;
  orderVersion: number;
};

export type AdmissionResult =
  | { admitted: true; decisionId: string }
  | { admitted: false; reason: string };

export interface AdmissionDependencies {
  verifyExistingControls(input: AdmissionInput): Promise<boolean>;
  evaluatePolicy(input: AdmissionInput): Promise<OpaAdmissionResult>;
  persistDecision(input: AdmissionInput, decision: OpaAdmissionResult): Promise<string>;
  commitAdmission(input: {
    workOrderId: string;
    actor: string;
    expectedVersion: number;
    decisionId: string;
    persistedEvidenceId: string;
  }): Promise<boolean>;
}

export async function admitGovernedOrder(
  input: AdmissionInput,
  deps: AdmissionDependencies,
): Promise<AdmissionResult> {
  try {
    if (!(await deps.verifyExistingControls(input))) {
      return { admitted: false, reason: "existing-controls-rejected" };
    }
    const decision = await deps.evaluatePolicy(input);
    const evidenceId = await deps.persistDecision(input, decision);
    if (!decision.allow || !decision.evidence.decisionId || !evidenceId) {
      return { admitted: false, reason: "opa-or-evidence-rejected" };
    }
    const committed = await deps.commitAdmission({
      workOrderId: input.workOrderId,
      actor: input.actor,
      expectedVersion: input.orderVersion,
      decisionId: decision.evidence.decisionId,
      persistedEvidenceId: evidenceId,
    });
    if (!committed) return { admitted: false, reason: "order-state-changed" };
    return { admitted: true, decisionId: decision.evidence.decisionId };
  } catch {
    return { admitted: false, reason: "admission-failed-closed" };
  }
}
