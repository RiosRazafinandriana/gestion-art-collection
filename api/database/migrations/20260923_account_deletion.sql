BEGIN;

ALTER TABLE medusa_collection_users
ADD COLUMN IF NOT EXISTS deletion_requested_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS deletion_scheduled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS auth_version INTEGER NOT NULL DEFAULT 1;

ALTER TABLE medusa_collection_users
DROP CONSTRAINT IF EXISTS medusa_collection_users_status_check,
DROP CONSTRAINT IF EXISTS medusa_collection_users_auth_version_check,
DROP CONSTRAINT IF EXISTS medusa_collection_users_deletion_dates_check;

ALTER TABLE medusa_collection_users
ADD CONSTRAINT medusa_collection_users_status_check CHECK (
  status IN (
    'pending',
    'active',
    'rejected',
    'suspended',
    'deletion_pending',
    'deletion_processing',
    'deleted'
  )
),
ADD CONSTRAINT medusa_collection_users_auth_version_check CHECK (
  auth_version >= 1
),
ADD CONSTRAINT medusa_collection_users_deletion_dates_check CHECK (
  (
    status IN ('deletion_pending', 'deletion_processing')
    AND deletion_requested_at IS NOT NULL
    AND deletion_scheduled_at IS NOT NULL
    AND deleted_at IS NULL
  )
  OR (
    status = 'deleted'
    AND deletion_requested_at IS NOT NULL
    AND deletion_scheduled_at IS NOT NULL
    AND deleted_at IS NOT NULL
  )
  OR (
    status NOT IN ('deletion_pending', 'deletion_processing', 'deleted')
    AND deletion_requested_at IS NULL
    AND deletion_scheduled_at IS NULL
    AND deleted_at IS NULL
  )
);

CREATE INDEX IF NOT EXISTS medusa_collection_users_deletion_schedule_idx
ON medusa_collection_users(status, deletion_scheduled_at)
WHERE status IN ('deletion_pending', 'deletion_processing');

COMMIT;
