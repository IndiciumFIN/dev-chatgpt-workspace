-- BL-002 + BL-004: integrity FKs and audit TRUNCATE protection (candidate)
BEGIN;
DO $migration$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_concept_release' AND conrelid = 'terminology.concepts'::regclass) THEN
    ALTER TABLE terminology.concepts ADD CONSTRAINT fk_concept_release FOREIGN KEY (source_id, version) REFERENCES terminology.releases (source_id, version) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_source_file_release' AND conrelid = 'terminology.source_files'::regclass) THEN
    ALTER TABLE terminology.source_files ADD CONSTRAINT fk_source_file_release FOREIGN KEY (source_id, version) REFERENCES terminology.releases (source_id, version) NOT VALID;
  END IF;
END;
$migration$;
REVOKE UPDATE, DELETE, TRUNCATE ON terminology.audit_log FROM PUBLIC;
DROP TRIGGER IF EXISTS trg_audit_log_no_truncate ON terminology.audit_log;
CREATE TRIGGER trg_audit_log_no_truncate BEFORE TRUNCATE ON terminology.audit_log FOR EACH STATEMENT EXECUTE FUNCTION terminology.prevent_audit_mutation();
COMMIT;
