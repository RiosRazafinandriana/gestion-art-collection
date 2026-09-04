import { Role } from '../../common/auth/role.enum';

export enum InstancesStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export const ALLOWED_STATUS_TRANSITIONS: Record<
  Role,
  Record<InstancesStatus, InstancesStatus[]>
> = {
  [Role.Admin]: {
    [InstancesStatus.PENDING]: [
      InstancesStatus.IN_PROGRESS,
      InstancesStatus.INACTIVE,
    ],
    [InstancesStatus.IN_PROGRESS]: [
      InstancesStatus.ACTIVE,
      InstancesStatus.INACTIVE,
    ],
    [InstancesStatus.ACTIVE]: [],
    [InstancesStatus.INACTIVE]: [],
  },

  [Role.Client]: {
    [InstancesStatus.PENDING]: [InstancesStatus.INACTIVE],
    [InstancesStatus.IN_PROGRESS]: [InstancesStatus.INACTIVE],
    [InstancesStatus.ACTIVE]: [InstancesStatus.INACTIVE],
    [InstancesStatus.INACTIVE]: [],
  },
};
