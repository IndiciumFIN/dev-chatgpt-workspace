import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getValidator, listRegisteredValidators } from "./registry.ts";

describe("validator registry candidate boundaries", () => {
  it("retains all nine validator IDs without granting admission", () => {
    assert.deepEqual([...listRegisteredValidators()].sort(), ["schema_validator","human_review_validator","cid10_validator","cid11_validator","loinc_validator","mesh_validator","cvx_validator","ncm_validator","catmat_validator"].sort());
  });
  it("rejects missing and arbitrary caller-supplied schemas", async () => {
    const v = getValidator("schema_validator")!;
    for (const input of [null, {}, {schema: {}, data: {}}, {schema: {type: "object", required: ["id"]}, data: {}}, {schema: {type: "object"}, data: {a: 1}}]) {
      const result = await v(input, {workOrderId: "WO-1"});
      assert.equal(result.passed, false);
      assert.equal(result.reason, "trusted-schema-engine-not-configured");
    }
  });
  it("rejects all unverified human review claims", async () => {
    const v = getValidator("human_review_validator")!;
    for (const input of [null, {}, {reviewerId: "rev-1", evidenceRef: "evidence://ok", approved: true}, {receiptId: "r1", repository: {findVerifiedReceipt: async () => ({decision: "APPROVED"})}}]) {
      const result = await v(input, {workOrderId: "WO-1"});
      assert.equal(result.passed, false);
      assert.equal(result.reason, "trusted-review-repository-not-configured");
    }
  });
  it("all terminology validators remain fail-closed", async () => {
    for (const id of ["cid10_validator","cid11_validator","loinc_validator","mesh_validator","cvx_validator","ncm_validator","catmat_validator"]) {
      const result = await getValidator(id)!({}, {workOrderId: "WO-1"});
      assert.equal(result.passed, false);
      assert.equal(result.reason, "lookup-source-not-configured");
    }
  });
});
