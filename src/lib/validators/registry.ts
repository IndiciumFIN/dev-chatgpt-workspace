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

/** Candidate: no caller-supplied schema constitutes a trusted canonical contract. */
registerValidator("schema_validator", (_input, { workOrderId }) => ({
  id: "schema_validator",
  passed: false,
  evidenceRef: `evidence://schema/${workOrderId}/not-admitted`,
  runRef: `run://${workOrderId}/schema`,
  reason: "trusted-schema-engine-not-configured",
}));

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

/** BL-014 is implemented separately. Until the server supplies a trusted receipt
 * repository, no caller-provided approval or repository is accepted here. */
registerValidator("human_review_validator", (_input, { workOrderId }) => ({
  id: "human_review_validator",
  passed: false,
  evidenceRef: `evidence://human/${workOrderId}/not-admitted`,
  runRef: `run://${workOrderId}/human`,
  reason: "trusted-review-repository-not-configured",
}));
