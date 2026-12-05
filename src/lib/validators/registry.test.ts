import { describe, it, expect } from "node:test";
import assert from "node:assert/strict";
import { getValidator, listRegisteredValidators } from "./registry.ts";

describe("validator registry", () => {
  it("registers the expected validators", () => {
    const ids = listRegisteredValidators();
    assert.ok(ids.includes("schema_validator"));
    assert.ok(ids.includes("human_review_validator"));
    assert.ok(ids.includes("cid10_validator"));
  });

  it("schema_validator fails closed without input", async () => {
    const v = getValidator("schema_validator")!;
    const result = await v({}, { workOrderId: "WO-1" });
    assert.equal(result.passed, false);
    assert.match(result.evidenceRef, /missing-input/);
  });

  it("schema_validator accepts a simple object", async () => {
    const v = getValidator("schema_validator")!;
    const result = await v({ schema: {}, data: { a: 1 } }, { workOrderId: "WO-1" });
    assert.equal(result.passed, true);
  });

  it("terminology validators fail closed", async () => {
    const v = getValidator("cid10_validator")!;
    const result = await v({}, { workOrderId: "WO-1" });
    assert.equal(result.passed, false);
    assert.equal(result.reason, "lookup-source-not-configured");
  });

  it("human_review_validator requires independent receipt", async () => {
    const v = getValidator("human_review_validator")!;
    const fail = await v({}, { workOrderId: "WO-1" });
    assert.equal(fail.passed, false);

    const ok = await v(
      { reviewerId: "rev-1", evidenceRef: "evidence://ok", approved: true },
      { workOrderId: "WO-1" },
    );
    assert.equal(ok.passed, true);
  });
});
