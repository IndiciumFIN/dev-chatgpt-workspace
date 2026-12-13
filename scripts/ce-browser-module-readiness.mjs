// Bounded readiness probe; never retries or suppresses the actual E2E assertions.
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:4173";
const entry = "/node_modules/@tanstack/react-start/dist/plugin/default-entry/client.tsx";
let last = "not attempted";
for (let attempt = 1; attempt <= 30; attempt++) {
  try {
    const response = await fetch(origin + entry, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    const type = response.headers.get("content-type") ?? "";
    const body = await response.text();
    last = `HTTP ${response.status}, content-type ${type}, bytes ${body.length}`;
    if (response.ok && /javascript|ecmascript/i.test(type) && body.trim().length > 0) {
      console.log("CE_BROWSER_MODULE_READINESS PASS", last);
      process.exit(0);
    }
  } catch (error) {
    last = String(error);
  }
  await new Promise(resolve => setTimeout(resolve, 1000));
}
assert.fail("CE_BROWSER_MODULE_READINESS FAIL: " + last);
