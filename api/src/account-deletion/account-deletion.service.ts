import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthSessionsRepository } from '../auth/auth-sessions.repository';
import { PasswordHashService } from '../auth/password-hash.service';
import { PasswordResetTokensRepository } from '../auth/password-reset/password-reset-tokens.repository';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import { ClientProductInstanceImagesStorage } from '../client-products-instances/client-product-instance-images.storage';
import { UsersRepository } from '../users/users.repository';
import {
  AccountDeletionRepository,
  type DeletionCandidate,
} from './account-deletion.repository';

const DEFAULT_GRACE_DAYS = 30;
const DEFAULT_PURGE_BATCH_SIZE = 50;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const PURGE_LEASE_MILLISECONDS = 6 * 60 * 60 * 1000;
const INVALID_PASSWORD_HASH =
  '$2b$12$Mypp5M8ouyuK3YYSBmUmxO8VRZs9DGZtxWZ9yP2Id1wvl/ED9.y/S';

export interface AccountDeletionSchedule {
  scheduledFor: string;
}

export interface AccountDeletionPurgeSummary {
  examined: number;
  purged: number;
  deferred: number;
  failed: number;
}

@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name);

  constructor(
    private readonly accountDeletionRepository: AccountDeletionRepository,
    private readonly usersRepository: UsersRepository,
    private readonly sessionsRepository: AuthSessionsRepository,
    private readonly passwordResetTokensRepository: PasswordResetTokensRepository,
    private readonly passwordHashService: PasswordHashService,
    private readonly imagesStorage: ClientProductInstanceImagesStorage,
    private readonly configService: ConfigService,
  ) {}

  async requestDeletion(
    userId: string,
    currentPassword: string,
    now = new Date(),
  ): Promise<AccountDeletionSchedule> {
    const user = await this.usersRepository.findById(userId);
    const passwordMatches = await this.passwordHashService.matches(
      currentPassword,
      user?.passwordHash ?? INVALID_PASSWORD_HASH,
    );

    if (
      !user ||
      !passwordMatches ||
      user.status !== UserStatus.Active ||
      !user.role
    ) {
      throw new UnauthorizedException('Unable to delete account');
    }

    if (
      user.role === Role.Admin &&
      !(await this.accountDeletionRepository.hasOtherActiveAdmin(user.id))
    ) {
      throw new ConflictException(
        'The last active administrator cannot be deleted',
      );
    }

    const scheduledFor = new Date(
      now.getTime() + this.getGraceDays() * MILLISECONDS_PER_DAY,
    );
    const transitioned = await this.accountDeletionRepository.requestDeletion(
      user.id,
      user.authVersion,
      now.toISOString(),
      scheduledFor.toISOString(),
    );

    if (!transitioned) {
      throw new ConflictException('Account state has changed');
    }

    await this.bestEffortInvalidateCredentials(user.id);

    return { scheduledFor: scheduledFor.toISOString() };
  }

  async cancelDeletion(
    email: string,
    password: string,
    now = new Date(),
  ): Promise<void> {
    const user = await this.usersRepository.findByEmail(
      email.trim().toLowerCase(),
    );
    const passwordMatches = await this.passwordHashService.matches(
      password,
      user?.passwordHash ?? INVALID_PASSWORD_HASH,
    );

    if (
      !user ||
      !passwordMatches ||
      user.status !== UserStatus.DeletionPending
    ) {
      throw new UnauthorizedException('Unable to cancel account deletion');
    }

    await Promise.all([
      this.sessionsRepository.revokeAllSessionsForUser(user.id),
      this.passwordResetTokensRepository.deleteForUser(user.id),
    ]);

    const transitioned = await this.accountDeletionRepository.cancelDeletion(
      user.id,
      user.authVersion,
      now.toISOString(),
    );

    if (!transitioned) {
      throw new ConflictException(
        'Account deletion can no longer be cancelled',
      );
    }
  }

  async purgeDueAccounts(
    now = new Date(),
  ): Promise<AccountDeletionPurgeSummary> {
    const candidates = await this.accountDeletionRepository.findDueCandidates(
      now.toISOString(),
      this.getPurgeBatchSize(),
    );
    const summary: AccountDeletionPurgeSummary = {
      examined: candidates.length,
      purged: 0,
      deferred: 0,
      failed: 0,
    };

    for (const candidate of candidates) {
      try {
        const result = await this.purgeCandidate(candidate, now);
        summary[result] += 1;
      } catch (error) {
        summary.failed += 1;
        this.logger.error(
          `Unable to purge account ${candidate.id}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }

    return summary;
  }

  private async purgeCandidate(
    candidate: DeletionCandidate,
    now: Date,
  ): Promise<'purged' | 'deferred'> {
    if (
      candidate.status === UserStatus.DeletionProcessing &&
      candidate.updatedAt !== null &&
      Date.parse(candidate.updatedAt) > now.getTime() - PURGE_LEASE_MILLISECONDS
    ) {
      return 'deferred';
    }

    if (
      candidate.status === UserStatus.DeletionPending &&
      (await this.accountDeletionRepository.hasNonTerminalOrders(candidate.id))
    ) {
      return 'deferred';
    }

    const purgeAuthVersion = await this.accountDeletionRepository.claimForPurge(
      candidate.id,
      candidate.status,
      candidate.authVersion,
      now.toISOString(),
    );

    if (purgeAuthVersion === null) {
      return 'deferred';
    }

    const instanceIds =
      await this.accountDeletionRepository.findClientInstanceIds(candidate.id);
    const storagePaths =
      await this.accountDeletionRepository.findImageStoragePaths(instanceIds);

    await this.imagesStorage.remove(storagePaths);
    await this.accountDeletionRepository.deleteImageRecords(instanceIds);
    await this.accountDeletionRepository.clearInstanceCustomNames(instanceIds);
    await Promise.all([
      this.sessionsRepository.deleteAllSessionsForUser(candidate.id),
      this.passwordResetTokensRepository.deleteForUser(candidate.id),
    ]);

    if (instanceIds.length === 0) {
      const deleted = await this.accountDeletionRepository.deleteUser(
        candidate.id,
        purgeAuthVersion,
      );

      if (!deleted) {
        throw new ConflictException(
          'Account state has changed during deletion',
        );
      }

      return 'purged';
    }

    const passwordHash = await this.passwordHashService.hash(
      `${randomUUID()}${randomUUID()}`,
    );
    const anonymized = await this.accountDeletionRepository.anonymizeUser(
      candidate.id,
      purgeAuthVersion,
      `deleted+${randomUUID()}@invalid.local`,
      passwordHash,
      now.toISOString(),
    );

    if (!anonymized) {
      throw new ConflictException(
        'Account state has changed during anonymization',
      );
    }

    return 'purged';
  }

  private async bestEffortInvalidateCredentials(userId: string): Promise<void> {
    const results = await Promise.allSettled([
      this.sessionsRepository.revokeAllSessionsForUser(userId),
      this.passwordResetTokensRepository.deleteForUser(userId),
    ]);

    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.error(
          `Unable to finish credential cleanup for account ${userId}`,
          result.reason instanceof Error ? result.reason.stack : undefined,
        );
      }
    }
  }

  private getGraceDays(): number {
    return this.readBoundedInteger(
      'ACCOUNT_DELETION_GRACE_DAYS',
      DEFAULT_GRACE_DAYS,
      1,
      365,
    );
  }

  private getPurgeBatchSize(): number {
    return this.readBoundedInteger(
      'ACCOUNT_DELETION_PURGE_BATCH_SIZE',
      DEFAULT_PURGE_BATCH_SIZE,
      1,
      500,
    );
  }

  private readBoundedInteger(
    key: string,
    fallback: number,
    minimum: number,
    maximum: number,
  ): number {
    const configuredValue = this.configService.get<string>(key);
    const value =
      configuredValue === undefined ? fallback : Number(configuredValue);

    if (!Number.isInteger(value) || value < minimum || value > maximum) {
      throw new Error(
        `${key} must be an integer between ${minimum} and ${maximum}`,
      );
    }

    return value;
  }
}
