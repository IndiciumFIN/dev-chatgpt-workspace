/**
 * Conector fail-closed para MeSH (NLM).
 * Não baixa a base e não autentica nesta versão candidata.
 * Retorna evidência mesmo na falha.
 *
 * Status: CANDIDATE. Não promove mesh_validator.
 */

export type MeshLookupResult = {
  descriptor: string;
  found: boolean;
  preferredTerm?: string;
  evidenceRef: string;
  runRef: string;
  reason?: string;
};

export async function lookupMesh(
  descriptor: string,
  context: { workOrderId: string },
): Promise<MeshLookupResult> {
  const normalized = descriptor.trim();
  const runRef = `run://${context.workOrderId}/mesh/${encodeURIComponent(normalized)}`;

  if (!normalized || normalized.length < 2) {
    return {
      descriptor: normalized,
      found: false,
      evidenceRef: `evidence://mesh/${context.workOrderId}/invalid-descriptor`,
      runRef,
      reason: "invalid-descriptor-format",
    };
  }

  return {
    descriptor: normalized,
    found: false,
    evidenceRef: `evidence://mesh/${context.workOrderId}/source-not-loaded`,
    runRef,
    reason: "terminology-source-not-loaded",
  };
}

export function meshValidatorResult(lookup: MeshLookupResult) {
  return {
    id: "mesh_validator",
    passed: lookup.found,
    evidenceRef: lookup.evidenceRef,
    runRef: lookup.runRef,
    reason: lookup.reason,
  };
}
