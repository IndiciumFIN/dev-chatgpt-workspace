-- BL-003: RLS and role segregation (candidate)
BEGIN;
DO $roles$
DECLARE role_name TEXT;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['ce_terminology_reader','ce_terminology_importer','ce_terminology_reviewer','ce_terminology_auditor']
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN NOBYPASSRLS', role_name);
    END IF;
  END LOOP;
END;
$roles$;
REVOKE ALL ON SCHEMA terminology FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA terminology FROM PUBLIC;
GRANT USAGE ON SCHEMA terminology TO ce_terminology_reader, ce_terminology_importer, ce_terminology_reviewer, ce_terminology_auditor;
DO $rls$
DECLARE table_name TEXT;
BEGIN
  FOR table_name IN SELECT tablename FROM pg_tables WHERE schemaname = 'terminology'
  LOOP
    EXECUTE format('ALTER TABLE terminology.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE terminology.%I FORCE ROW LEVEL SECURITY', table_name);
  END LOOP;
END;
$rls$;
GRANT SELECT ON terminology.sources, terminology.releases, terminology.concepts, terminology.designations TO ce_terminology_reader;
COMMIT;
