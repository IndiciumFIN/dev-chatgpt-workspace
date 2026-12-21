import assert from "node:assert/strict";
import test from "node:test";
import { agentConclusion, humanSignature, layerReady } from "./owner-conclusion.ts";

test("conclusion leaves exactly the human signature and does not release", () => {
  assert.equal(agentConclusion.prepared, "99%");
  assert.equal(agentConclusion.human, "1%");
  assert.equal(agentConclusion.release, false);
  assert.equal(humanSignature.length, 5);
  assert.equal(layerReady.git, true);
  assert.equal(layerReady.kernelFailClosed, true);
  assert.equal(layerReady.remoteWrite, false);
  assert.equal(layerReady.clinicalRelease, false);
  assert.equal(layerReady.legalClearance, false);
});
