-- Candidata: governança terminológica (não aplicada no banco remoto).
-- Status: DRAFT. Requer revisão independente antes de qualquer carga.
-- Não promove validadores. Não altera o Kernel.

create schema if not exists terminology;

create table if not exists terminology.sources (
  id text primary key,
  name text not null,
  institution text not null,
  primary_url text not null,
  license_summary text not null default '',
  status text not null default 'identified' check (status in ('identified', 'licensed', 'loaded', 'retired')),
  created_at timestamptz not null default now()
);

create table if not exists terminology.releases (
  source_id text not null references terminology.sources (id),
  version text not null,
  released_at date,
  notes text not null default '',
  primary key (source_id, version)
);

create table if not exists terminology.source_files (
  id text primary key,
  source_id text not null references terminology.sources (id),
  version text not null,
  file_name text not null,
  sha256 text not null,
  byte_size bigint,
  downloaded_at timestamptz,
  unique (source_id, version, file_name)
);

create table if not exists terminology.concepts (
  id text primary key,
  source_id text not null references terminology.sources (id),
  code text not null,
  status text not null default 'active' check (status in ('active', 'inactive', 'retired')),
  valid_from date,
  valid_to date,
  unique (source_id, code)
);

create table if not exists terminology.designations (
  concept_id text not null references terminology.concepts (id),
  language text not null default 'pt',
  designation text not null,
  preferred boolean not null default false,
  primary key (concept_id, language, designation)
);

create table if not exists terminology.validation_evidence (
  id text primary key,
  validator_id text not null,
  work_order_id text not null,
  evidence_ref text not null,
  run_ref text not null,
  passed boolean not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_concepts_source_code on terminology.concepts (source_id, code);
create index if not exists idx_evidence_validator on terminology.validation_evidence (validator_id, work_order_id);
