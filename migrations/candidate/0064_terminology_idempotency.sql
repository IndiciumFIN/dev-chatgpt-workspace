-- Candidata: correção de idempotência da 0063.
-- Compatível com reexecução em PostgreSQL 17.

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
