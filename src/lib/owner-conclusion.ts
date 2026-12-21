/** O que o agente concluiu. O 1% restante e assinatura humana. Nao e release. */
export const agentConclusion = {
  prepared: "99%",
  human: "1%",
  release: false,
} as const;

export const humanSignature = [
  { id: "braden-morse", act: "confirmar o numerico ou anexar a licenca" },
  { id: "issue-142", act: "assinar a auditoria juridica e fechar a issue" },
  { id: "vercel-db", act: "confirmar a DATABASE_URL da Vercel" },
  { id: "auth-oauth", act: "decidir ligar a auth e rotacionar o OAuth" },
  { id: "exames-149", act: "validar intervalos e interpretacoes" },
] as const;

export const layerReady = {
  git: true,
  numericTools: true,
  rightsPrepared: true,
  lgpdContextLocal: true,
  authOffByDefault: true,
  ensureRoleSubscriberOnly: true,
  kernelFailClosed: true,
  examesCandidateNotIndexed: true,
  remoteWrite: false,
  clinicalRelease: false,
  legalClearance: false,
} as const;
