/** Registro candidato de snapshots terminológicos isolados.
 *  Não carrega dados. Não promove validadores. */
export interface SnapshotCandidate {
  id: string;
  institution: string;
  status: 'IDENTIFIED_NOT_LOADED';
  sha256?: string;
}

export const SNAPSHOT_CANDIDATES: SnapshotCandidate[] = [
  { id: 'cid10', institution: 'OMS / DATASUS', status: 'IDENTIFIED_NOT_LOADED' },
  { id: 'cid11', institution: 'OMS', status: 'IDENTIFIED_NOT_LOADED' },
  { id: 'loinc', institution: 'Regenstrief', status: 'IDENTIFIED_NOT_LOADED' },
  { id: 'mesh', institution: 'NLM', status: 'IDENTIFIED_NOT_LOADED' },
  { id: 'cvx', institution: 'CDC', status: 'IDENTIFIED_NOT_LOADED' },
  { id: 'ncm', institution: 'Receita Federal', status: 'IDENTIFIED_NOT_LOADED' },
  { id: 'catmat', institution: 'Compras.gov.br', status: 'IDENTIFIED_NOT_LOADED' },
];

export function getSnapshotCandidate(id: string): SnapshotCandidate | undefined {
  return SNAPSHOT_CANDIDATES.find(s => s.id === id);
}
