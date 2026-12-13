-- Candidata: endurecimento das tabelas terminológicas.
-- Status: DRAFT. Não aplicada no banco remoto.
-- Sintaxe compatível com PostgreSQL 17.

-- Versionamento de conceitos
alter table terminology.concepts
  add column if not exists version text not null default '1';

-- Remover unicidade antiga e recriar incluindo version
alter table terminology.concepts
  drop constraint if exists concepts_source_id_code_key;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'concepts_source_id_code_version_key'
      and conrelid = 'terminology.concepts'::regclass
  ) then
    alter table terminology.concepts
      add constraint concepts_source_id_code_version_key
      unique (source_id, code, version);
  end if;
end $$;

-- SHA-256 obrigatório e formato
alter table terminology.source_files
  alter column sha256 set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_sha256_format'
      and conrelid = 'terminology.source_files'::regclass
  ) then
    alter table terminology.source_files
      add constraint chk_sha256_format
      check (sha256 ~ '^[a-f0-9]{64}$');
  end if;
end $$;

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

-- Índices
create index if not exists idx_concepts_version on terminology.concepts (source_id, code, version);
create index if not exists idx_source_files_sha on terminology.source_files (sha256);
create index if not exists idx_import_runs_file on terminology.import_runs (source_file_id);
create index if not exists idx_licenses_source on terminology.licenses (source_id);

-- Licença por release
alter table terminology.licenses
  add column if not exists release_version text;

-- Aprovador não vazio
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chk_approver_not_empty'
      and conrelid = 'terminology.approvals'::regclass
  ) then
    alter table terminology.approvals
      add constraint chk_approver_not_empty
      check (length(trim(approver)) > 0);
  end if;
end $$;
