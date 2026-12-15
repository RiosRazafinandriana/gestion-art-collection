import { BadRequestException, Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Role } from '../../common/auth/role.enum';
import { UserStatus } from '../../common/auth/user-status.enum';
import type { UsersRepository } from '../../users/users.repository';
import type { AuthSessionsRepository } from '../auth-sessions.repository';
import type { PasswordHashService } from '../password-hash.service';
import type { PasswordResetTokensRepository } from './password-reset-tokens.repository';
import { PasswordResetService } from './password-reset.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const RAW_TOKEN = 'a'.repeat(43);
const TOKEN_HASH = 'b'.repeat(64);
const EXPIRES_AT = new Date('2026-09-21T10:30:00.000Z');

function createService() {
  const usersRepository = {
    findPasswordResetCandidateByEmail: jest.fn(),
    findById: jest.fn(),
    updatePassword: jest.fn(),
  };
  const sessionsRepository = {
    revokeAllSessionsForUser: jest.fn(),
  };
  const tokensRepository = {
    hasTokenCreatedAfter: jest.fn(),
    store: jest.fn(),
    consumeValidToken: jest.fn(),
    deleteForUser: jest.fn(),
  };
  const tokenService = {
    ttlMinutes: 30,
    generateToken: jest.fn().mockReturnValue(RAW_TOKEN),
    hashToken: jest.fn().mockReturnValue(TOKEN_HASH),
    createExpirationDate: jest.fn().mockReturnValue(EXPIRES_AT),
  };
  const passwordHashService = {
    hash: jest.fn().mockResolvedValue('bcrypt-password-hash'),
  };
  const configService = {
    getOrThrow: jest.fn().mockReturnValue('https://portal.example.com'),
    get: jest
      .fn()
      .mockImplementation((key: string) =>
        key === 'PASSWORD_RESET_COOLDOWN_SECONDS' ? '120' : undefined,
      ),
  };
  const mailer = {
    sendPasswordReset: jest.fn(),
  };

  return {
    usersRepository,
    sessionsRepository,
    tokensRepository,
    tokenService,
    passwordHashService,
    configService,
    mailer,
    service: new PasswordResetService(
      usersRepository as unknown as UsersRepository,
      sessionsRepository as unknown as AuthSessionsRepository,
      tokensRepository as unknown as PasswordResetTokensRepository,
      tokenService,
      passwordHashService as unknown as PasswordHashService,
      configService as unknown as ConfigService,
      mailer,
    ),
  };
}

describe('PasswordResetService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-09-21T10:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('stores a hashed token and emails the raw token to an active client', async () => {
    const { usersRepository, tokensRepository, mailer, service } =
      createService();
    usersRepository.findPasswordResetCandidateByEmail.mockResolvedValue({
      id: USER_ID,
      firstName: 'Marie',
      email: 'marie@example.com',
      status: UserStatus.Active,
      role: Role.Client,
    });
    tokensRepository.hasTokenCreatedAfter.mockResolvedValue(false);

    await service.requestPasswordReset('  MARIE@EXAMPLE.COM ');

    expect(
      usersRepository.findPasswordResetCandidateByEmail,
    ).toHaveBeenCalledWith('marie@example.com');
    expect(tokensRepository.store).toHaveBeenCalledWith({
      userId: USER_ID,
      tokenHash: TOKEN_HASH,
      expiresAt: EXPIRES_AT,
    });
    expect(mailer.sendPasswordReset).toHaveBeenCalledWith({
      recipient: 'marie@example.com',
      firstName: 'Marie',
      resetUrl: `https://portal.example.com/reset-password?token=${RAW_TOKEN}&portal=client`,
      expiresInMinutes: 30,
    });
    expect(tokensRepository.store).not.toHaveBeenCalledWith(
      expect.objectContaining({ tokenHash: RAW_TOKEN }),
    );
  });

  it('uses the representative portal for administrators', async () => {
    const { usersRepository, tokensRepository, mailer, service } =
      createService();
    usersRepository.findPasswordResetCandidateByEmail.mockResolvedValue({
      id: USER_ID,
      firstName: 'Ada',
      email: 'ada@example.com',
      status: UserStatus.Active,
      role: Role.Admin,
    });
    tokensRepository.hasTokenCreatedAfter.mockResolvedValue(false);

    await service.requestPasswordReset('ada@example.com');

    expect(mailer.sendPasswordReset).toHaveBeenCalledWith({
      recipient: 'ada@example.com',
      firstName: 'Ada',
      resetUrl: `https://portal.example.com/reset-password?token=${RAW_TOKEN}&portal=representative`,
      expiresInMinutes: 30,
    });
  });

  it.each([
    null,
    {
      id: USER_ID,
      firstName: 'Marie',
      email: 'marie@example.com',
      status: UserStatus.Suspended,
      role: Role.Client,
    },
  ])('silently ignores an unavailable account', async (candidate) => {
    const { usersRepository, tokensRepository, mailer, service } =
      createService();
    usersRepository.findPasswordResetCandidateByEmail.mockResolvedValue(
      candidate,
    );

    await expect(
      service.requestPasswordReset('marie@example.com'),
    ).resolves.toBeUndefined();
    expect(tokensRepository.store).not.toHaveBeenCalled();
    expect(mailer.sendPasswordReset).not.toHaveBeenCalled();
  });

  it('suppresses repeated email during the account cooldown', async () => {
    const { usersRepository, tokensRepository, mailer, service } =
      createService();
    usersRepository.findPasswordResetCandidateByEmail.mockResolvedValue({
      id: USER_ID,
      firstName: 'Marie',
      email: 'marie@example.com',
      status: UserStatus.Active,
      role: Role.Client,
    });
    tokensRepository.hasTokenCreatedAfter.mockResolvedValue(true);

    await service.requestPasswordReset('marie@example.com');

    expect(tokensRepository.store).not.toHaveBeenCalled();
    expect(mailer.sendPasswordReset).not.toHaveBeenCalled();
  });

  it('removes the unusable token when email delivery fails', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { usersRepository, tokensRepository, mailer, service } =
      createService();
    usersRepository.findPasswordResetCandidateByEmail.mockResolvedValue({
      id: USER_ID,
      firstName: 'Marie',
      email: 'marie@example.com',
      status: UserStatus.Active,
      role: Role.Client,
    });
    tokensRepository.hasTokenCreatedAfter.mockResolvedValue(false);
    mailer.sendPasswordReset.mockRejectedValue(new Error('mail unavailable'));

    await expect(
      service.requestPasswordReset('marie@example.com'),
    ).resolves.toBeUndefined();
    expect(tokensRepository.deleteForUser).toHaveBeenCalledWith(USER_ID);
  });

  it('changes the password and revokes sessions after consuming a token', async () => {
    const {
      usersRepository,
      sessionsRepository,
      tokensRepository,
      passwordHashService,
      service,
    } = createService();
    tokensRepository.consumeValidToken.mockResolvedValue({ userId: USER_ID });
    usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: 'old-hash',
      status: UserStatus.Active,
      role: Role.Client,
      authVersion: 4,
    });

    await service.resetPassword(RAW_TOKEN, 'new-password');

    expect(tokensRepository.consumeValidToken).toHaveBeenCalledWith(
      TOKEN_HASH,
      new Date('2026-09-21T10:00:00.000Z'),
    );
    expect(passwordHashService.hash).toHaveBeenCalledWith('new-password');
    expect(usersRepository.updatePassword).toHaveBeenCalledWith(
      USER_ID,
      'bcrypt-password-hash',
      4,
    );
    expect(sessionsRepository.revokeAllSessionsForUser).toHaveBeenCalledWith(
      USER_ID,
    );
    expect(tokensRepository.deleteForUser).toHaveBeenCalledWith(USER_ID);
  });

  it('returns the same error for an invalid token and an inactive user', async () => {
    const first = createService();
    first.tokensRepository.consumeValidToken.mockResolvedValue(null);

    await expect(
      first.service.resetPassword(RAW_TOKEN, 'new-password'),
    ).rejects.toMatchObject({
      constructor: BadRequestException,
      message: 'Invalid or expired password reset token',
    });

    const second = createService();
    second.tokensRepository.consumeValidToken.mockResolvedValue({
      userId: USER_ID,
    });
    second.usersRepository.findById.mockResolvedValue({
      id: USER_ID,
      passwordHash: 'old-hash',
      status: UserStatus.Suspended,
      role: Role.Client,
      authVersion: 4,
    });

    await expect(
      second.service.resetPassword(RAW_TOKEN, 'new-password'),
    ).rejects.toMatchObject({
      constructor: BadRequestException,
      message: 'Invalid or expired password reset token',
    });
    expect(second.usersRepository.updatePassword).not.toHaveBeenCalled();
  });
});
