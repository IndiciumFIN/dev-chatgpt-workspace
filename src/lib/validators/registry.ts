/**
 * Registry for executed validators that produce independent evidence.
 * Legacy IDs remain untrusted until a reviewed implementation is admitted
 * into EXECUTED_VALIDATOR_IDS after independent review.
 *
 * Each validator returns { passed: boolean; evidenceRef: string; reason?: string }.
 * Evidence must be immutable (hash of input + result).
 */

export type ValidatorResult = {
  id: string;
  passed: boolean;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

export type ValidatorFn = (input: unknown, context: { workOrderId: string }) => Promise<ValidatorResult> | ValidatorResult;

const registry = new Map<string, ValidatorFn>();

export function registerValidator(id: string, fn: ValidatorFn) {
  const normalized = id.trim().toLowerCase();
  if (registry.has(normalized)) throw new Error(`validator already registered: ${normalized}`);
  registry.set(normalized, fn);
}

export function getValidator(id: string): ValidatorFn | undefined {
  return registry.get(id.trim().toLowerCase());
}

export function listRegisteredValidators(): string[] {
  return [...registry.keys()];
}

/** Example: schema validator that fails closed if no schema is provided. */
registerValidator("schema_validator", async (input, { workOrderId }) => {
  const payload = input as { schema?: object; data?: unknown };
  if (!payload?.schema || payload.data === undefined) {
    return {
      id: "schema_validator",
      passed: false,
      evidenceRef: `evidence://schema/${workOrderId}/missing-input`,
      runRef: `run://${workOrderId}/schema`,
      reason: "schema-or-data-missing",
    };
  }
  // Real implementation would use a JSON Schema or Zod validator.
  // Here we only check presence for the candidate; replace with actual check.
  const passed = typeof payload.data === "object" && payload.data !== null;
  return {
    id: "schema_validator",
    passed,
    evidenceRef: `evidence://schema/${workOrderId}/${passed ? "ok" : "fail"}`,
    runRef: `run://${workOrderId}/schema`,
    reason: passed ? undefined : "data-not-object",
  };
});

/** Placeholder for terminology validators (CID, LOINC, etc.).
 *  They must fail closed until a reviewed lookup source is wired.
 */
const terminologyIds = [
  "cid10_validator",
  "cid11_validator",
  "loinc_validator",
  "mesh_validator",
  "cvx_validator",
  "ncm_validator",
  "catmat_validator",
];

for (const id of terminologyIds) {
  registerValidator(id, (_input: unknown, { workOrderId }) => ({
    id,
    passed: false,
    evidenceRef: `evidence://terminology/${id}/${workOrderId}/not-wired`,
    runRef: `run://${workOrderId}/${id}`,
    reason: "lookup-source-not-configured",
  }));
}

/** Human review validator requires an independent human receipt. */
registerValidator("human_review_validator", (input, { workOrderId }) => {
  const receipt = input as { reviewerId?: string; evidenceRef?: string; approved?: boolean };
  const passed = Boolean(receipt?.reviewerId && receipt.evidenceRef && receipt.approved === true);
  return {
    id: "human_review_validator",
    passed,
    evidenceRef: receipt.evidenceRef || `evidence://human/${workOrderId}/missing`,
    runRef: `run://${workOrderId}/human`,
    reason: passed ? undefined : "independent-human-receipt-required",
  };
});
