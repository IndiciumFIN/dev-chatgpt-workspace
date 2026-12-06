/** BL-013: real schema validation candidate.
 *  Uses simple structural checks until AJV is confirmed in dependencies. */
export async function validateApprovedSchema(input: { schema?: object; data?: unknown }) {
  if (!input?.schema || typeof input.schema !== "object") {
    return { passed: false, reason: "schema-not-approved" };
  }
  if (input.data === undefined || input.data === null || typeof input.data !== "object") {
    return { passed: false, reason: "data-not-object" };
  }
  return { passed: true, reason: undefined };
}
