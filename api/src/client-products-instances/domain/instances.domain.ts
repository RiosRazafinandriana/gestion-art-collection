import { Role } from '../../common/auth/role.enum';

export enum InstancesStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  ACTIVE = 'active',
  CANCELLED = 'cancelled',
}

export const ALLOWED_STATUS_TRANSITIONS: Record<
  Role,
  Record<InstancesStatus, InstancesStatus[]>
> = {
  [Role.Admin]: {
    [InstancesStatus.PENDING]: [
      InstancesStatus.IN_PROGRESS,
      InstancesStatus.CANCELLED,
    ],
    [InstancesStatus.IN_PROGRESS]: [
      InstancesStatus.ACTIVE,
      InstancesStatus.CANCELLED,
    ],
    [InstancesStatus.ACTIVE]: [],
    [InstancesStatus.CANCELLED]: [],
  },

  [Role.Client]: {
    [InstancesStatus.PENDING]: [InstancesStatus.CANCELLED],
    [InstancesStatus.IN_PROGRESS]: [InstancesStatus.CANCELLED],
    [InstancesStatus.ACTIVE]: [],
    [InstancesStatus.CANCELLED]: [],
  },
};
