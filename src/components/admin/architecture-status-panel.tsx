import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

/** Painel somente leitura do status de arquitetura, controles e administração.
 *  Não altera dados. Não autoriza publicação. */
export function ArchitectureStatusPanel() {
  return (
    <section className="ce-admin-panel" aria-label="Status de arquitetura e controles">
      <header className="ce-admin-panel-heading">
        <div>
          <h2>Arquitetura, Controles e Administração</h2>
          <p>Registro candidato. Percentuais históricos; sem homologação operacional.</p>
        </div>
        <ShieldCheck size={20} aria-hidden="true" />
      </header>
      <ul className="ce-admin-status-list">
        <li>
          <CheckCircle2 size={16} aria-hidden="true" />
          <div>
            <strong>Arquitetura e infraestrutura</strong>
            <span>Plano de controle, Kernel fail-closed e dicionário alinhados. OPA e banco remoto pendentes.</span>
          </div>
        </li>
        <li>
          <CheckCircle2 size={16} aria-hidden="true" />
          <div>
            <strong>Controles transversais</strong>
            <span>Regras allow/deny, agentes sem escrita, controles de IA com exigência humana. Regras de negócio ainda em rascunho.</span>
          </div>
        </li>
        <li>
          <AlertCircle size={16} aria-hidden="true" />
          <div>
            <strong>Administração e Template Builder</strong>
            <span>Superfícies locais com publicação bloqueada. Sem persistência remota e sem aprovação clínica.</span>
          </div>
        </li>
      </ul>
      <p className="ce-admin-detail-note">
        Este painel reflete o registro em registers/governance/architecture-controls-admin-status-20261205.v1.json. Não autoriza deploy nem altera o Kernel.
      </p>
    </section>
  );
}
