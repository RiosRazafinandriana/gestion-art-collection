import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import type { UsersRepository } from '../users/users.repository';
import type { AuthSessionsRepository } from './auth-sessions.repository';
import { AuthService } from './auth.service';
import type { AuthTokenService } from './auth-token.service';
import { PasswordHashService } from './password-hash.service';
import type { PasswordResetTokensRepository } from './password-reset/password-reset-tokens.repository';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';

function createService() {
  const usersRepository = {
    findById: jest.fn(),
    updatePassword: jest.fn(),
  };
  const sessionsRepository = {
    revokeAllSessionsForUser: jest.fn(),
  };
  const passwordResetTokensRepository = {
    deleteForUser: jest.fn(),
  };

  return {
    usersRepository,
    sessionsRepository,
    passwordResetTokensRepository,
    service: new AuthService(
      usersRepository as unknown as UsersRepository,
      sessionsRepository as unknown as AuthSessionsRepository,
      {} as AuthTokenService,
      new PasswordHashService(),
      passwordResetTokensRepository as unknown as PasswordResetTokensRepository,
    ),
  };
}

describe('AuthService changePassword', () => {
  it('hashes the new password and revokes every session', async () => {
    const {
      usersRepository,
      sessionsRepository,
      passwordResetTokensRepository,
      service,
    } = createService();
    const currentPassword = 'old-password';
    const currentHash = await bcrypt.hash(currentPassword, 4);
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: currentHash,
      status: UserStatus.Active,
      role: Role.Client,
      authVersion: 2,
    });
    usersRepository.updatePassword.mockResolvedValue(undefined);
    sessionsRepository.revokeAllSessionsForUser.mockResolvedValue(undefined);

    await service.changePassword(USER_ID, currentPassword, 'new-password');

    expect(usersRepository.updatePassword).toHaveBeenCalledTimes(1);
    const [, storedHash, expectedAuthVersion] = usersRepository.updatePassword
      .mock.calls[0] as [string, string, number];
    expect(storedHash).toMatch(/^\$2[aby]\$12\$/);
    await expect(bcrypt.compare('new-password', storedHash)).resolves.toBe(
      true,
    );
    expect(expectedAuthVersion).toBe(2);
    expect(sessionsRepository.revokeAllSessionsForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(passwordResetTokensRepository.deleteForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(
      usersRepository.updatePassword.mock.invocationCallOrder[0],
    ).toBeLessThan(
      sessionsRepository.revokeAllSessionsForUser.mock.invocationCallOrder[0],
    );
  });

  it('rejects an incorrect current password without writing', async () => {
    const {
      usersRepository,
      sessionsRepository,
      passwordResetTokensRepository,
      service,
    } = createService();
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: await bcrypt.hash('old-password', 4),
      status: UserStatus.Active,
      role: Role.Client,
      authVersion: 2,
    });

    await expect(
      service.changePassword(USER_ID, 'wrong-password', 'new-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(usersRepository.updatePassword).not.toHaveBeenCalled();
    expect(sessionsRepository.revokeAllSessionsForUser).not.toHaveBeenCalled();
    expect(passwordResetTokensRepository.deleteForUser).not.toHaveBeenCalled();
  });

  it('rejects reusing the current password', async () => {
    const {
      usersRepository,
      sessionsRepository,
      passwordResetTokensRepository,
      service,
    } = createService();
    const password = 'same-password';
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: await bcrypt.hash(password, 4),
      status: UserStatus.Active,
      role: Role.Client,
      authVersion: 2,
    });

    await expect(
      service.changePassword(USER_ID, password, password),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(usersRepository.updatePassword).not.toHaveBeenCalled();
    expect(sessionsRepository.revokeAllSessionsForUser).not.toHaveBeenCalled();
    expect(passwordResetTokensRepository.deleteForUser).not.toHaveBeenCalled();
  });
});
