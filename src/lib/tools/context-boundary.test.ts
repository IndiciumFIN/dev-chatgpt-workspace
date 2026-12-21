import assert from "node:assert/strict";
import test from "node:test";
import { CONTEXT_FIELDS, contextClassification, isContextField } from "./context-boundary.ts";

test("context fields are internal, bound, and not clinical authority", () => {
  assert.deepEqual([...CONTEXT_FIELDS], ["nome", "idade", "setor", "data"]);
  assert.equal(contextClassification.classification, "INTERNAL_CONFIG");
  assert.equal(contextClassification.bound, true);
  assert.equal(contextClassification.clinicalAuthority, false);
  assert.equal(contextClassification.persistedOnServer, false);
  for (const id of CONTEXT_FIELDS) assert.equal(isContextField(id), true);
  assert.equal(isContextField("escore"), false);
});
