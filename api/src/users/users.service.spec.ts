import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { AuthSessionsRepository } from '../auth/auth-sessions.repository';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import type { PasswordResetTokensRepository } from '../auth/password-reset/password-reset-tokens.repository';
import { ClientManagementStatus } from './client-management-status.enum';
import type { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';

function createService() {
  const repository = {
    findById: jest.fn(),
    findProfileById: jest.fn(),
    suspendClient: jest.fn(),
    updateProfile: jest.fn(),
  };
  const sessionsRepository = {
    revokeAllSessionsForUser: jest.fn(),
  };
  const passwordResetTokensRepository = {
    deleteForUser: jest.fn(),
  };

  return {
    repository,
    sessionsRepository,
    passwordResetTokensRepository,
    service: new UsersService(
      repository as unknown as UsersRepository,
      sessionsRepository as unknown as AuthSessionsRepository,
      passwordResetTokensRepository as unknown as PasswordResetTokensRepository,
    ),
  };
}

describe('UsersService profile management', () => {
  const profile = {
    id: USER_ID,
    firstName: 'Marie',
    lastName: 'Dupont',
    email: 'marie@example.com',
    role: Role.Client,
  };

  it('returns the current user profile', async () => {
    const { repository, service } = createService();
    repository.findProfileById.mockResolvedValue(profile);

    await expect(service.getCurrentProfile(USER_ID)).resolves.toEqual(profile);
    expect(repository.findProfileById).toHaveBeenCalledWith(USER_ID);
  });

  it('returns 404 when the profile cannot be found', async () => {
    const { repository, service } = createService();
    repository.findProfileById.mockResolvedValue(null);

    await expect(service.getCurrentProfile(USER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('normalizes and updates only supported profile fields', async () => {
    const { repository, passwordResetTokensRepository, service } =
      createService();
    repository.updateProfile.mockResolvedValue({
      ...profile,
      firstName: 'Jeanne',
      email: 'jeanne@example.com',
    });

    await expect(
      service.updateCurrentProfile(USER_ID, {
        first_name: '  Jeanne  ',
        email: '  JEANNE@EXAMPLE.COM ',
      }),
    ).resolves.toEqual({
      ...profile,
      firstName: 'Jeanne',
      email: 'jeanne@example.com',
    });
    expect(repository.updateProfile).toHaveBeenCalledWith(USER_ID, {
      firstName: 'Jeanne',
      lastName: undefined,
      email: 'jeanne@example.com',
    });
    expect(passwordResetTokensRepository.deleteForUser).toHaveBeenCalledWith(
      USER_ID,
    );
  });

  it('rejects an empty profile update', async () => {
    const { repository, service } = createService();

    await expect(
      service.updateCurrentProfile(USER_ID, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.updateProfile).not.toHaveBeenCalled();
  });

  it('keeps reset tokens when the email address is not being changed', async () => {
    const { repository, passwordResetTokensRepository, service } =
      createService();
    repository.updateProfile.mockResolvedValue({
      ...profile,
      firstName: 'Jeanne',
    });

    await service.updateCurrentProfile(USER_ID, { first_name: 'Jeanne' });

    expect(passwordResetTokensRepository.deleteForUser).not.toHaveBeenCalled();
  });
});

describe('UsersService client suspension', () => {
  const activeClient = {
    id: USER_ID,
    passwordHash: 'password-hash',
    status: UserStatus.Active,
    role: Role.Client,
    authVersion: 4,
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('suspends an active client and invalidates its credentials', async () => {
    const {
      repository,
      sessionsRepository,
      passwordResetTokensRepository,
      service,
    } = createService();
    repository.findById.mockResolvedValue(activeClient);
    repository.suspendClient.mockResolvedValue(true);

    await expect(
      service.updateClientStatus(
        USER_ID,
        ClientManagementStatus.Suspended,
      ),
    ).resolves.toBeUndefined();

    expect(repository.suspendClient).toHaveBeenCalledWith(USER_ID, 4);
    expect(sessionsRepository.revokeAllSessionsForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(passwordResetTokensRepository.deleteForUser).toHaveBeenCalledWith(
      USER_ID,
    );
  });

  it.each([
    null,
    { ...activeClient, role: Role.Admin },
  ])('returns 404 when the target is not a client', async (client) => {
    const { repository, service } = createService();
    repository.findById.mockResolvedValue(client);

    await expect(
      service.updateClientStatus(
        USER_ID,
        ClientManagementStatus.Suspended,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.suspendClient).not.toHaveBeenCalled();
  });

  it('returns 409 when the client is not active', async () => {
    const { repository, service } = createService();
    repository.findById.mockResolvedValue({
      ...activeClient,
      status: UserStatus.Suspended,
    });

    await expect(
      service.updateClientStatus(
        USER_ID,
        ClientManagementStatus.Suspended,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.suspendClient).not.toHaveBeenCalled();
  });

  it('returns 409 when the account state changes concurrently', async () => {
    const { repository, service } = createService();
    repository.findById.mockResolvedValue(activeClient);
    repository.suspendClient.mockResolvedValue(false);

    await expect(
      service.updateClientStatus(
        USER_ID,
        ClientManagementStatus.Suspended,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('keeps the successful suspension when credential cleanup fails', async () => {
    const {
      repository,
      sessionsRepository,
      passwordResetTokensRepository,
      service,
    } = createService();
    const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    repository.findById.mockResolvedValue(activeClient);
    repository.suspendClient.mockResolvedValue(true);
    sessionsRepository.revokeAllSessionsForUser.mockRejectedValue(
      new Error('session storage unavailable'),
    );
    passwordResetTokensRepository.deleteForUser.mockRejectedValue(
      new Error('token storage unavailable'),
    );

    await expect(
      service.updateClientStatus(
        USER_ID,
        ClientManagementStatus.Suspended,
      ),
    ).resolves.toBeUndefined();
    expect(logError).toHaveBeenCalledTimes(2);
  });
});
