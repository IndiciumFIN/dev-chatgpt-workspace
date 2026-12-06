/**
 * Registry for executed validators that produce independent evidence.
 * Legacy IDs remain untrusted until a reviewed implementation is admitted
 * into EXECUTED_VALIDATOR_IDS after independent review.
 *
 * Each validator returns { passed: boolean; evidenceRef: string; reason?: string }.
 * Evidence must be immutable (hash of input + result).
 */

import { cid10ValidatorResult, lookupCid10 } from "./connectors/cid10-connector.ts";
import { cid11ValidatorResult, lookupCid11 } from "./connectors/cid11-connector.ts";
import { loincValidatorResult, lookupLoinc } from "./connectors/loinc-connector.ts";
import { meshValidatorResult, lookupMesh } from "./connectors/mesh-connector.ts";
import { cvxValidatorResult, lookupCvx } from "./connectors/cvx-connector.ts";
import { ncmValidatorResult, lookupNcm } from "./connectors/ncm-connector.ts";
import { catmatValidatorResult, lookupCatmat } from "./connectors/catmat-connector.ts";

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
  const passed = typeof payload.data === "object" && payload.data !== null;
  return {
    id: "schema_validator",
    passed,
    evidenceRef: `evidence://schema/${workOrderId}/${passed ? "ok" : "fail"}`,
    runRef: `run://${workOrderId}/schema`,
    reason: passed ? undefined : "data-not-object",
  };
});

registerValidator("cid10_validator", async (input, ctx) => {
  const code = typeof input === "string" ? input : (input as { code?: string })?.code ?? "";
  const lookup = await lookupCid10(code, ctx);
  return cid10ValidatorResult(lookup);
});

registerValidator("cid11_validator", async (input, ctx) => {
  const code = typeof input === "string" ? input : (input as { code?: string })?.code ?? "";
  const lookup = await lookupCid11(code, ctx);
  return cid11ValidatorResult(lookup);
});

registerValidator("loinc_validator", async (input, ctx) => {
  const code = typeof input === "string" ? input : (input as { code?: string })?.code ?? "";
  const lookup = await lookupLoinc(code, ctx);
  return loincValidatorResult(lookup);
});

registerValidator("mesh_validator", async (input, ctx) => {
  const descriptor = typeof input === "string" ? input : (input as { descriptor?: string })?.descriptor ?? "";
  const lookup = await lookupMesh(descriptor, ctx);
  return meshValidatorResult(lookup);
});

registerValidator("cvx_validator", async (input, ctx) => {
  const code = typeof input === "string" ? input : (input as { code?: string })?.code ?? "";
  const lookup = await lookupCvx(code, ctx);
  return cvxValidatorResult(lookup);
});

registerValidator("ncm_validator", async (input, ctx) => {
  const code = typeof input === "string" ? input : (input as { code?: string })?.code ?? "";
  const lookup = await lookupNcm(code, ctx);
  return ncmValidatorResult(lookup);
});

registerValidator("catmat_validator", async (input, ctx) => {
  const code = typeof input === "string" ? input : (input as { code?: string })?.code ?? "";
  const lookup = await lookupCatmat(code, ctx);
  return catmatValidatorResult(lookup);
});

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
