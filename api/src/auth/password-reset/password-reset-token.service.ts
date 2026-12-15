import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';

const DEFAULT_TTL_MINUTES = 30;
const MIN_TTL_MINUTES = 5;
const MAX_TTL_MINUTES = 120;

@Injectable()
export class PasswordResetTokenService {
  readonly ttlMinutes: number;

  constructor(configService: ConfigService) {
    const configuredTtl = configService.get<string>(
      'PASSWORD_RESET_TTL_MINUTES',
    );
    const ttlMinutes = configuredTtl
      ? Number(configuredTtl)
      : DEFAULT_TTL_MINUTES;

    if (
      !Number.isInteger(ttlMinutes) ||
      ttlMinutes < MIN_TTL_MINUTES ||
      ttlMinutes > MAX_TTL_MINUTES
    ) {
      throw new Error(
        `PASSWORD_RESET_TTL_MINUTES must be an integer between ${MIN_TTL_MINUTES} and ${MAX_TTL_MINUTES}`,
      );
    }

    this.ttlMinutes = ttlMinutes;
  }

  generateToken(): string {
    return randomBytes(32).toString('base64url');
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  createExpirationDate(now = new Date()): Date {
    return new Date(now.getTime() + this.ttlMinutes * 60_000);
  }
}
