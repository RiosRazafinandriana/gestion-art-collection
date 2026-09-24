export enum UserStatus {
  Pending = 'pending',
  Active = 'active',
  Rejected = 'rejected',
  Suspended = 'suspended',
  DeletionPending = 'deletion_pending',
  DeletionProcessing = 'deletion_processing',
  Deleted = 'deleted',
}

export function isUserStatus(value: unknown): value is UserStatus {
  return (
    value === UserStatus.Pending ||
    value === UserStatus.Active ||
    value === UserStatus.Rejected ||
    value === UserStatus.Suspended ||
    value === UserStatus.DeletionPending ||
    value === UserStatus.DeletionProcessing ||
    value === UserStatus.Deleted
  );
}
