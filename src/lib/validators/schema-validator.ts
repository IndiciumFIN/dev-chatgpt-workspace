/** BL-013 candidate: never approve data without a trusted schema engine.
 * Structural checks alone do not establish schema conformance.
 */
export async function validateApprovedSchema(input: { schema?: object; data?: unknown }) {
  if (!input?.schema || typeof input.schema !== "object" || Array.isArray(input.schema)) {
    return { passed: false, reason: "schema-not-approved" };
  }
  if (input.data === undefined || input.data === null || typeof input.data !== "object") {
    return { passed: false, reason: "data-not-object" };
  }
  return { passed: false, reason: "approved-schema-engine-unavailable" };
}
