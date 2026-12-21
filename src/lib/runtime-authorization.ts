/** HOLD_HUMAN trava homologacao, nao execucao. O runtime privado continua nao autorizado. */
export const holdHumanScope = "homologation-only" as const;

export const runtimeAuthorization = {
  privateImportAuthorized: false,
  remoteWriteAuthorized: false,
  clinicalReleaseAuthorized: false,
  reason: "execucao permitida; homologacao continua HOLD_HUMAN",
} as const;

export function canUsePrivateImport(): boolean {
  return runtimeAuthorization.privateImportAuthorized;
}
