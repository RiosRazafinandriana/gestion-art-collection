import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '../../common/auth/role.enum';
import { UserStatus } from '../../common/auth/user-status.enum';
import { TRANSACTIONAL_MAILER } from '../../mail/mail.constants';
import type { TransactionalMailer } from '../../mail/mail.types';
import { UsersRepository } from '../../users/users.repository';
import { AuthSessionsRepository } from '../auth-sessions.repository';
import { PasswordHashService } from '../password-hash.service';
import { PasswordResetTokenService } from './password-reset-token.service';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';

const DEFAULT_COOLDOWN_SECONDS = 120;
const MIN_COOLDOWN_SECONDS = 30;
const MAX_COOLDOWN_SECONDS = 3_600;
const INVALID_RESET_TOKEN_MESSAGE = 'Invalid or expired password reset token';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly sessionsRepository: AuthSessionsRepository,
    private readonly tokensRepository: PasswordResetTokensRepository,
    private readonly tokenService: PasswordResetTokenService,
    private readonly passwordHashService: PasswordHashService,
    private readonly configService: ConfigService,
    @Inject(TRANSACTIONAL_MAILER)
    private readonly mailer: TransactionalMailer,
  ) {}

  async requestPasswordReset(email: string): Promise<void> {
    const frontendBaseUrl = this.getFrontendBaseUrl();
    const cooldownSeconds = this.getCooldownSeconds();
    const normalizedEmail = email.trim().toLowerCase();
    const candidate =
      await this.usersRepository.findPasswordResetCandidateByEmail(
        normalizedEmail,
      );

    if (
      !candidate ||
      candidate.status !== UserStatus.Active ||
      !candidate.role
    ) {
      return;
    }

    const cooldownThreshold = new Date(Date.now() - cooldownSeconds * 1_000);
    const hasRecentToken = await this.tokensRepository.hasTokenCreatedAfter(
      candidate.id,
      cooldownThreshold,
    );

    if (hasRecentToken) {
      return;
    }

    const rawToken = this.tokenService.generateToken();
    const tokenHash = this.tokenService.hashToken(rawToken);
    const expiresAt = this.tokenService.createExpirationDate();

    await this.tokensRepository.store({
      userId: candidate.id,
      tokenHash,
      expiresAt,
    });

    const resetUrl = this.buildResetUrl(
      frontendBaseUrl,
      rawToken,
      candidate.role,
    );

    try {
      await this.mailer.sendPasswordReset({
        recipient: candidate.email,
        firstName: candidate.firstName,
        resetUrl,
        expiresInMinutes: this.tokenService.ttlMinutes,
      });
    } catch (error) {
      this.logger.error(
        `Unable to send password reset email for user ${candidate.id}`,
        error instanceof Error ? error.stack : undefined,
      );

      try {
        await this.tokensRepository.deleteForUser(candidate.id);
      } catch (cleanupError) {
        this.logger.error(
          `Unable to clean up password reset token for user ${candidate.id}`,
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = this.tokenService.hashToken(token);
    const consumedToken = await this.tokensRepository.consumeValidToken(
      tokenHash,
      new Date(),
    );

    if (!consumedToken) {
      throw new BadRequestException(INVALID_RESET_TOKEN_MESSAGE);
    }

    const user = await this.usersRepository.findById(consumedToken.userId);

    if (!user || user.status !== UserStatus.Active || !user.role) {
      throw new BadRequestException(INVALID_RESET_TOKEN_MESSAGE);
    }

    const passwordHash = await this.passwordHashService.hash(newPassword);
    await this.usersRepository.updatePassword(
      user.id,
      passwordHash,
      user.authVersion,
    );
    await Promise.all([
      this.sessionsRepository.revokeAllSessionsForUser(user.id),
      this.tokensRepository.deleteForUser(user.id),
    ]);
  }

  private getFrontendBaseUrl(): URL {
    const configuredUrl =
      this.configService.getOrThrow<string>('FRONTEND_BASE_URL');
    let url: URL;

    try {
      url = new URL(configuredUrl);
    } catch {
      throw new Error('FRONTEND_BASE_URL must be an absolute URL');
    }

    const isLocalDevelopment =
      url.hostname === 'localhost' || url.hostname === '127.0.0.1';

    if (url.protocol !== 'https:' && !isLocalDevelopment) {
      throw new Error('FRONTEND_BASE_URL must use HTTPS');
    }

    return url;
  }

  private getCooldownSeconds(): number {
    const configuredCooldown = this.configService.get<string>(
      'PASSWORD_RESET_COOLDOWN_SECONDS',
    );
    const cooldownSeconds = configuredCooldown
      ? Number(configuredCooldown)
      : DEFAULT_COOLDOWN_SECONDS;

    if (
      !Number.isInteger(cooldownSeconds) ||
      cooldownSeconds < MIN_COOLDOWN_SECONDS ||
      cooldownSeconds > MAX_COOLDOWN_SECONDS
    ) {
      throw new Error(
        `PASSWORD_RESET_COOLDOWN_SECONDS must be an integer between ${MIN_COOLDOWN_SECONDS} and ${MAX_COOLDOWN_SECONDS}`,
      );
    }

    return cooldownSeconds;
  }

  private buildResetUrl(
    frontendBaseUrl: URL,
    token: string,
    role: Role,
  ): string {
    const resetUrl = new URL('/reset-password', frontendBaseUrl);
    resetUrl.searchParams.set('token', token);
    resetUrl.searchParams.set(
      'portal',
      role === Role.Admin ? 'representative' : 'client',
    );
    return resetUrl.toString();
  }
}
