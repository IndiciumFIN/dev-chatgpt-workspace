-- Candidata: completação das tabelas de governança terminológica.
-- Status: DRAFT. Não aplicada no banco remoto.
-- Não promove validadores. Não altera o Kernel.

create table if not exists terminology.relationships (
  id text primary key,
  source_concept_id text not null references terminology.concepts (id),
  target_concept_id text not null references terminology.concepts (id),
  relationship_type text not null,
  unique (source_concept_id, target_concept_id, relationship_type)
);

create table if not exists terminology.mappings (
  id text primary key,
  source_concept_id text not null references terminology.concepts (id),
  target_source_id text not null,
  target_code text not null,
  mapping_type text not null default 'equivalent',
  created_at timestamptz not null default now()
);

create table if not exists terminology.validation_rules (
  id text primary key,
  source_id text not null references terminology.sources (id),
  rule_name text not null,
  expression text not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'retired'))
);

create table if not exists terminology.validation_runs (
  id text primary key,
  rule_id text not null references terminology.validation_rules (id),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'passed', 'failed'))
);

create table if not exists terminology.approvals (
  id text primary key,
  target_table text not null,
  target_id text not null,
  approver text not null,
  approved_at timestamptz not null default now(),
  notes text not null default ''
);

create table if not exists terminology.audit_log (
  id text primary key,
  actor text not null,
  action text not null,
  target_table text not null,
  target_id text not null,
  occurred_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb
);

create table if not exists terminology.import_runs (
  id text primary key,
  source_file_id text not null references terminology.source_files (id),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'succeeded', 'failed')),
  rows_loaded bigint not null default 0
);

create table if not exists terminology.licenses (
  id text primary key,
  source_id text not null references terminology.sources (id),
  license_text text not null,
  accepted_at timestamptz,
  accepted_by text
);

create index if not exists idx_relationships_source on terminology.relationships (source_concept_id);
create index if not exists idx_mappings_source on terminology.mappings (source_concept_id);
create index if not exists idx_audit_log_target on terminology.audit_log (target_table, target_id);
