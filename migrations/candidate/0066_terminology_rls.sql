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
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name AND (rolsuper OR rolbypassrls OR rolcanlogin OR rolcreaterole OR rolcreatedb OR rolreplication)) THEN
      RAISE EXCEPTION 'Unsafe existing terminology role: %', role_name;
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
-- Candidate least-privilege baseline: only the existing reader grant is enabled.
-- No importer/reviewer writes or auditor access until the approved role matrix
-- and trusted identity/evidence paths are implemented.
DROP POLICY IF EXISTS ce_reader_sources ON terminology.sources;
CREATE POLICY ce_reader_sources ON terminology.sources FOR SELECT TO ce_terminology_reader
  USING (status = 'loaded');
DROP POLICY IF EXISTS ce_reader_releases ON terminology.releases;
CREATE POLICY ce_reader_releases ON terminology.releases FOR SELECT TO ce_terminology_reader
  USING (EXISTS (SELECT 1 FROM terminology.sources s WHERE s.id = releases.source_id AND s.status = 'loaded'));
DROP POLICY IF EXISTS ce_reader_concepts ON terminology.concepts;
CREATE POLICY ce_reader_concepts ON terminology.concepts FOR SELECT TO ce_terminology_reader
  USING (status = 'active' AND EXISTS (SELECT 1 FROM terminology.releases r WHERE r.source_id = concepts.source_id AND r.version = concepts.version));
DROP POLICY IF EXISTS ce_reader_designations ON terminology.designations;
CREATE POLICY ce_reader_designations ON terminology.designations FOR SELECT TO ce_terminology_reader
  USING (EXISTS (SELECT 1 FROM terminology.concepts c WHERE c.id = designations.concept_id));
COMMIT;
