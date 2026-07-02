-- =============================================================
-- Multi-Cloud Migration for the resource_db.cloud_resources table
-- =============================================================
-- Adds the cloud-agnostic columns introduced by the GCP + Kubernetes
-- integration:
--   * cloud_provider   (NEW)  — "AWS" or "GCP", existing rows default to AWS
--   * aws_resource_id → cloud_resource_id (RENAME)
--
-- WHY THIS IS A MANUAL SCRIPT:
--   The app uses `spring.jpa.hibernate.ddl-auto: update`. Hibernate will
--   automatically ADD the new `cloud_provider` and (a fresh) `cloud_resource_id`
--   column, but it will NOT rename `aws_resource_id`. To preserve existing
--   resource ids you must run the rename below against any pre-existing DB.
--
--   Run against an EXISTING database only. On a fresh volume the table is
--   created by Hibernate with the correct columns, so this script is a no-op.
--
-- Usage:
--   mysql -u root -p resource_db < 2026_07_multicloud__add_provider_and_rename.sql
-- =============================================================

USE resource_db;

-- --- 1. Add cloud_provider if it is missing (idempotent) --------------------
SET @has_provider := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cloud_resources'
      AND COLUMN_NAME = 'cloud_provider'
);
SET @sql_add := IF(@has_provider = 0,
    'ALTER TABLE cloud_resources ADD COLUMN cloud_provider VARCHAR(10) NOT NULL DEFAULT ''AWS''',
    'SELECT ''cloud_provider already exists — skipping''');
PREPARE stmt FROM @sql_add;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- --- 2. Rename aws_resource_id → cloud_resource_id (only if the old column
--        still exists and the new one does not) --------------------------------
SET @has_old := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cloud_resources'
      AND COLUMN_NAME = 'aws_resource_id'
);
SET @has_new := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cloud_resources'
      AND COLUMN_NAME = 'cloud_resource_id'
);
SET @sql_rename := IF(@has_old = 1 AND @has_new = 0,
    'ALTER TABLE cloud_resources CHANGE COLUMN aws_resource_id cloud_resource_id VARCHAR(255)',
    'SELECT ''No rename needed (already migrated or old column absent)''');
PREPARE stmt FROM @sql_rename;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- --- 3. Backfill provider for any legacy rows -------------------------------
UPDATE cloud_resources SET cloud_provider = 'AWS' WHERE cloud_provider IS NULL OR cloud_provider = '';
