import { Role } from '../common/auth/role.enum';
import type { AccountDeletionService } from './account-deletion.service';
import { AccountDeletionController } from './account-deletion.controller';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('AccountDeletionController', () => {
  it('uses the authenticated principal rather than accepting a target user id', async () => {
    const service = {
      requestDeletion: jest.fn().mockResolvedValue({
        scheduledFor: '2026-10-23T08:00:00.000Z',
      }),
      cancelDeletion: jest.fn(),
    };
    const controller = new AccountDeletionController(
      service as unknown as AccountDeletionService,
    );

    await expect(
      controller.requestDeletion(
        { current_password: 'current-password' },
        { userId: USER_ID, role: Role.Client },
      ),
    ).resolves.toEqual({ scheduledFor: '2026-10-23T08:00:00.000Z' });
    expect(service.requestDeletion).toHaveBeenCalledWith(
      USER_ID,
      'current-password',
    );
  });

  it('delegates public cancellation credentials', async () => {
    const service = {
      requestDeletion: jest.fn(),
      cancelDeletion: jest.fn().mockResolvedValue(undefined),
    };
    const controller = new AccountDeletionController(
      service as unknown as AccountDeletionService,
    );

    await controller.cancelDeletion({
      email: 'client@example.com',
      password: 'password',
    });
    expect(service.cancelDeletion).toHaveBeenCalledWith(
      'client@example.com',
      'password',
    );
  });
});
