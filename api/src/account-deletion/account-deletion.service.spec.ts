import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { AuthSessionsRepository } from '../auth/auth-sessions.repository';
import type { PasswordResetTokensRepository } from '../auth/password-reset/password-reset-tokens.repository';
import type { ClientProductInstanceImagesStorage } from '../client-products-instances/client-product-instance-images.storage';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import type { UsersRepository } from '../users/users.repository';
import type { AccountDeletionRepository } from './account-deletion.repository';
import { AccountDeletionService } from './account-deletion.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const NOW = new Date('2026-09-23T08:00:00.000Z');

function createService() {
  const accountDeletionRepository = {
    hasOtherActiveAdmin: jest.fn(),
    requestDeletion: jest.fn(),
    cancelDeletion: jest.fn(),
    findDueCandidates: jest.fn(),
    hasNonTerminalOrders: jest.fn(),
    claimForPurge: jest.fn(),
    findClientInstanceIds: jest.fn(),
    findImageStoragePaths: jest.fn(),
    deleteImageRecords: jest.fn(),
    clearInstanceCustomNames: jest.fn(),
    anonymizeUser: jest.fn(),
    deleteUser: jest.fn(),
  };
  const usersRepository = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
  };
  const sessionsRepository = {
    revokeAllSessionsForUser: jest.fn().mockResolvedValue(undefined),
    deleteAllSessionsForUser: jest.fn().mockResolvedValue(undefined),
  };
  const passwordResetTokensRepository = {
    deleteForUser: jest.fn().mockResolvedValue(undefined),
  };
  const passwordHashService = {
    matches: jest.fn(),
    hash: jest.fn().mockResolvedValue('anonymized-password-hash'),
  };
  const imagesStorage = {
    remove: jest.fn().mockResolvedValue(undefined),
  };
  const configService = {
    get: jest.fn((key: string) => {
      if (key === 'ACCOUNT_DELETION_GRACE_DAYS') return '30';
      if (key === 'ACCOUNT_DELETION_PURGE_BATCH_SIZE') return '50';
      return undefined;
    }),
  };

  return {
    accountDeletionRepository,
    usersRepository,
    sessionsRepository,
    passwordResetTokensRepository,
    passwordHashService,
    imagesStorage,
    service: new AccountDeletionService(
      accountDeletionRepository as unknown as AccountDeletionRepository,
      usersRepository as unknown as UsersRepository,
      sessionsRepository as unknown as AuthSessionsRepository,
      passwordResetTokensRepository as unknown as PasswordResetTokensRepository,
      passwordHashService,
      imagesStorage as unknown as ClientProductInstanceImagesStorage,
      configService as unknown as ConfigService,
    ),
  };
}

describe('AccountDeletionService', () => {
  it('schedules an owned active account and invalidates its credentials', async () => {
    const {
      service,
      usersRepository,
      passwordHashService,
      accountDeletionRepository,
      sessionsRepository,
      passwordResetTokensRepository,
    } = createService();
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: 'stored-hash',
      status: UserStatus.Active,
      role: Role.Client,
      authVersion: 3,
    });
    passwordHashService.matches.mockResolvedValue(true);
    accountDeletionRepository.requestDeletion.mockResolvedValue(true);

    await expect(
      service.requestDeletion(USER_ID, 'current-password', NOW),
    ).resolves.toEqual({ scheduledFor: '2026-10-23T08:00:00.000Z' });
    expect(accountDeletionRepository.requestDeletion).toHaveBeenCalledWith(
      USER_ID,
      3,
      NOW.toISOString(),
      '2026-10-23T08:00:00.000Z',
    );
    expect(sessionsRepository.revokeAllSessionsForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(passwordResetTokensRepository.deleteForUser).toHaveBeenCalledWith(
      USER_ID,
    );
  });

  it('rejects an incorrect current password without changing state', async () => {
    const {
      service,
      usersRepository,
      passwordHashService,
      accountDeletionRepository,
    } = createService();
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: 'stored-hash',
      status: UserStatus.Active,
      role: Role.Client,
      authVersion: 1,
    });
    passwordHashService.matches.mockResolvedValue(false);

    await expect(
      service.requestDeletion(USER_ID, 'wrong-password', NOW),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(accountDeletionRepository.requestDeletion).not.toHaveBeenCalled();
  });

  it('protects the last active administrator', async () => {
    const {
      service,
      usersRepository,
      passwordHashService,
      accountDeletionRepository,
    } = createService();
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: 'stored-hash',
      status: UserStatus.Active,
      role: Role.Admin,
      authVersion: 1,
    });
    passwordHashService.matches.mockResolvedValue(true);
    accountDeletionRepository.hasOtherActiveAdmin.mockResolvedValue(false);

    await expect(
      service.requestDeletion(USER_ID, 'current-password', NOW),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(accountDeletionRepository.requestDeletion).not.toHaveBeenCalled();
  });

  it('revokes credentials before restoring a pending account', async () => {
    const {
      service,
      usersRepository,
      passwordHashService,
      accountDeletionRepository,
      sessionsRepository,
    } = createService();
    usersRepository.findByEmail.mockResolvedValue({
      id: USER_ID,
      passwordHash: 'stored-hash',
      status: UserStatus.DeletionPending,
      role: Role.Client,
      authVersion: 4,
    });
    passwordHashService.matches.mockResolvedValue(true);
    accountDeletionRepository.cancelDeletion.mockResolvedValue(true);

    await service.cancelDeletion(' CLIENT@example.com ', 'password', NOW);

    expect(usersRepository.findByEmail).toHaveBeenCalledWith(
      'client@example.com',
    );
    expect(accountDeletionRepository.cancelDeletion).toHaveBeenCalledWith(
      USER_ID,
      4,
      NOW.toISOString(),
    );
    expect(
      sessionsRepository.revokeAllSessionsForUser.mock.invocationCallOrder[0],
    ).toBeLessThan(
      accountDeletionRepository.cancelDeletion.mock.invocationCallOrder[0],
    );
  });

  it('defers a due deletion while an order is non-terminal', async () => {
    const { service, accountDeletionRepository } = createService();
    accountDeletionRepository.findDueCandidates.mockResolvedValue([
      {
        id: USER_ID,
        status: UserStatus.DeletionPending,
        authVersion: 2,
        scheduledAt: NOW.toISOString(),
      },
    ]);
    accountDeletionRepository.hasNonTerminalOrders.mockResolvedValue(true);

    await expect(service.purgeDueAccounts(NOW)).resolves.toEqual({
      examined: 1,
      purged: 0,
      deferred: 1,
      failed: 0,
    });
    expect(accountDeletionRepository.claimForPurge).not.toHaveBeenCalled();
  });

  it('physically deletes a due account without instances', async () => {
    const {
      service,
      accountDeletionRepository,
      sessionsRepository,
      passwordResetTokensRepository,
    } = createService();
    accountDeletionRepository.findDueCandidates.mockResolvedValue([
      {
        id: USER_ID,
        status: UserStatus.DeletionPending,
        authVersion: 2,
        scheduledAt: NOW.toISOString(),
      },
    ]);
    accountDeletionRepository.hasNonTerminalOrders.mockResolvedValue(false);
    accountDeletionRepository.claimForPurge.mockResolvedValue(3);
    accountDeletionRepository.findClientInstanceIds.mockResolvedValue([]);
    accountDeletionRepository.findImageStoragePaths.mockResolvedValue([]);
    accountDeletionRepository.deleteUser.mockResolvedValue(true);

    await expect(service.purgeDueAccounts(NOW)).resolves.toMatchObject({
      purged: 1,
      failed: 0,
    });
    expect(sessionsRepository.deleteAllSessionsForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(passwordResetTokensRepository.deleteForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(accountDeletionRepository.deleteUser).toHaveBeenCalledWith(
      USER_ID,
      3,
    );
  });

  it('does not reclaim processing work while another worker lease is fresh', async () => {
    const { service, accountDeletionRepository } = createService();
    accountDeletionRepository.findDueCandidates.mockResolvedValue([
      {
        id: USER_ID,
        status: UserStatus.DeletionProcessing,
        authVersion: 3,
        scheduledAt: NOW.toISOString(),
        updatedAt: new Date(NOW.getTime() - 60_000).toISOString(),
      },
    ]);

    await expect(service.purgeDueAccounts(NOW)).resolves.toEqual({
      examined: 1,
      purged: 0,
      deferred: 1,
      failed: 0,
    });
    expect(accountDeletionRepository.claimForPurge).not.toHaveBeenCalled();
  });

  it('removes personal content and anonymizes an account with history', async () => {
    const {
      service,
      accountDeletionRepository,
      imagesStorage,
      passwordHashService,
    } = createService();
    accountDeletionRepository.findDueCandidates.mockResolvedValue([
      {
        id: USER_ID,
        status: UserStatus.DeletionProcessing,
        authVersion: 5,
        scheduledAt: NOW.toISOString(),
      },
    ]);
    accountDeletionRepository.findClientInstanceIds.mockResolvedValue([
      'instance-1',
    ]);
    accountDeletionRepository.findImageStoragePaths.mockResolvedValue([
      'client/image.webp',
    ]);
    accountDeletionRepository.claimForPurge.mockResolvedValue(6);
    accountDeletionRepository.anonymizeUser.mockResolvedValue(true);

    await expect(service.purgeDueAccounts(NOW)).resolves.toMatchObject({
      purged: 1,
      failed: 0,
    });
    expect(imagesStorage.remove).toHaveBeenCalledWith(['client/image.webp']);
    expect(accountDeletionRepository.deleteImageRecords).toHaveBeenCalledWith([
      'instance-1',
    ]);
    expect(
      accountDeletionRepository.clearInstanceCustomNames,
    ).toHaveBeenCalledWith(['instance-1']);
    expect(passwordHashService.hash).toHaveBeenCalled();
    expect(accountDeletionRepository.anonymizeUser).toHaveBeenCalledWith(
      USER_ID,
      6,
      expect.stringMatching(/^deleted\+[0-9a-f-]+@invalid\.local$/),
      'anonymized-password-hash',
      NOW.toISOString(),
    );
  });
});
