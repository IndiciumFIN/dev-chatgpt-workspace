import assert from "node:assert/strict";
import test from "node:test";
import { canUsePrivateImport, holdHumanScope, runtimeAuthorization } from "./runtime-authorization.ts";

test("hold human blocks homologation, not execution, and keeps the private runtime closed", () => {
  assert.equal(holdHumanScope, "homologation-only");
  assert.equal(canUsePrivateImport(), false);
  assert.equal(runtimeAuthorization.remoteWriteAuthorized, false);
  assert.equal(runtimeAuthorization.clinicalReleaseAuthorized, false);
});
