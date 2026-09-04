export enum UserStatus {
  Pending = 'pending',
  Active = 'active',
  Rejected = 'rejected',
  Suspended = 'suspended',
}

export function isUserStatus(value: unknown): value is UserStatus {
  return (
    value === UserStatus.Pending ||
    value === UserStatus.Active ||
    value === UserStatus.Rejected ||
    value === UserStatus.Suspended
  );
}
