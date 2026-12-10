-- One-time MySQL migration. Stop application writes before running this script.
ALTER TABLE enquiries
    ADD COLUMN read_at DATETIME NULL;

-- Treat all enquiries already in the database as read.
UPDATE enquiries
SET read_at = COALESCE(created_at, updated_at, CURRENT_TIMESTAMP)
WHERE read_at IS NULL;
