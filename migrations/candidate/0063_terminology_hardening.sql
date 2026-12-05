-- Candidata: endurecimento das tabelas terminológicas.
-- Status: DRAFT. Não aplicada no banco remoto.
-- Não promove validadores. Não altera o Kernel.

-- Versionamento de conceitos
alter table terminology.concepts
  add column if not exists version text not null default '1';

-- Integridade SHA-256 obrigatória em source_files
alter table terminology.source_files
  alter column sha256 set not null;

alter table terminology.source_files
  add constraint if not exists chk_sha256_format
  check (sha256 ~ '^[a-f0-9]{64}$');

-- Imutabilidade da trilha de auditoria
create or replace function terminology.prevent_audit_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'terminology.audit_log is immutable';
end;
$$;

drop trigger if exists trg_audit_log_immutable on terminology.audit_log;
create trigger trg_audit_log_immutable
  before update or delete on terminology.audit_log
  for each row execute function terminology.prevent_audit_mutation();

-- Índices adicionais
create index if not exists idx_concepts_version on terminology.concepts (source_id, code, version);
create index if not exists idx_source_files_sha on terminology.source_files (sha256);
create index if not exists idx_import_runs_file on terminology.import_runs (source_file_id);
create index if not exists idx_licenses_source on terminology.licenses (source_id);

-- Rastreabilidade de licença por release
alter table terminology.licenses
  add column if not exists release_version text;

-- Segregação mínima de aprovação
alter table terminology.approvals
  add constraint if not exists chk_approver_not_empty
  check (length(trim(approver)) > 0);
