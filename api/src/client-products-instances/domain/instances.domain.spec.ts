import { Role } from '../../common/auth/role.enum';
import {
  ALLOWED_STATUS_TRANSITIONS,
  InstancesStatus,
} from './instances.domain';

describe('instance status transitions', () => {
  it('allows administrators to process or cancel pending orders', () => {
    expect(
      ALLOWED_STATUS_TRANSITIONS[Role.Admin][InstancesStatus.PENDING],
    ).toEqual([InstancesStatus.IN_PROGRESS, InstancesStatus.CANCELLED]);
  });

  it('allows administrators to complete or cancel in-progress orders', () => {
    expect(
      ALLOWED_STATUS_TRANSITIONS[Role.Admin][InstancesStatus.IN_PROGRESS],
    ).toEqual([InstancesStatus.ACTIVE, InstancesStatus.CANCELLED]);
  });

  it('allows clients to cancel orders that are not complete', () => {
    expect(
      ALLOWED_STATUS_TRANSITIONS[Role.Client][InstancesStatus.PENDING],
    ).toEqual([InstancesStatus.CANCELLED]);
    expect(
      ALLOWED_STATUS_TRANSITIONS[Role.Client][InstancesStatus.IN_PROGRESS],
    ).toEqual([InstancesStatus.CANCELLED]);
  });

  it('keeps completed and cancelled orders terminal for every role', () => {
    for (const role of [Role.Admin, Role.Client]) {
      expect(ALLOWED_STATUS_TRANSITIONS[role][InstancesStatus.ACTIVE]).toEqual(
        [],
      );
      expect(
        ALLOWED_STATUS_TRANSITIONS[role][InstancesStatus.CANCELLED],
      ).toEqual([]);
    }
  });
});
