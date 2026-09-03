import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

const WEBHOOK_SECRET_HEADER = 'x-webhook-secret';
const MINIMUM_SECRET_LENGTH_BYTES = 32;

@Injectable()
export class WebhookSecretGuard implements CanActivate {
  private readonly expectedSecretHash: Buffer;

  constructor(configService: ConfigService) {
    const secret = configService.getOrThrow<string>('WEBHOOK_SECRET');

    if (Buffer.byteLength(secret, 'utf8') < MINIMUM_SECRET_LENGTH_BYTES) {
      throw new Error(
        `WEBHOOK_SECRET must contain at least ${MINIMUM_SECRET_LENGTH_BYTES} bytes`,
      );
    }

    this.expectedSecretHash = this.hashSecret(secret);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const providedSecret = request.headers[WEBHOOK_SECRET_HEADER];

    if (typeof providedSecret !== 'string') {
      throw new UnauthorizedException('Missing or invalid webhook secret');
    }

    const providedSecretHash = this.hashSecret(providedSecret);
    const isValid = timingSafeEqual(
      providedSecretHash,
      this.expectedSecretHash,
    );

    if (!isValid) {
      throw new UnauthorizedException('Missing or invalid webhook secret');
    }

    return true;
  }

  private hashSecret(secret: string): Buffer {
    return createHash('sha256').update(secret, 'utf8').digest();
  }
}
