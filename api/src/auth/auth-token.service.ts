import { createHash, randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';
import { isRole, type Role } from '../common/auth/role.enum';
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  TokenPair,
} from './auth.types';

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
const JWT_ISSUER = 'medusa-collection-api';
const JWT_AUDIENCE = 'medusa-collection';

@Injectable()
export class AuthTokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    this.accessSecret = configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.refreshSecret = configService.getOrThrow<string>('JWT_REFRESH_SECRET');
  }

  createRefreshExpirationDate(now = new Date()): Date {
    return new Date(now.getTime() + REFRESH_TTL_SECONDS * 1000);
  }

  async createTokenPair(
    userId: string,
    role: Role,
    authVersion: number,
    sessionId: string,
    refreshExpiresAt: Date,
  ): Promise<TokenPair> {
    const refreshExpiration = Math.floor(refreshExpiresAt.getTime() / 1000);
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          sub: userId,
          role,
          auth_version: authVersion,
          token_use: 'access',
        },
        {
          secret: this.accessSecret,
          algorithm: 'HS256',
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
          expiresIn: ACCESS_TTL_SECONDS,
        },
      ),
      this.jwtService.signAsync(
        {
          sub: userId,
          sid: sessionId,
          jti: randomUUID(),
          auth_version: authVersion,
          token_use: 'refresh',
          exp: refreshExpiration,
        },
        {
          secret: this.refreshSecret,
          algorithm: 'HS256',
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      ),
    ]);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TTL_SECONDS,
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<
        Record<string, unknown>
      >(token, {
        secret: this.accessSecret,
        algorithms: ['HS256'],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        maxAge: ACCESS_TTL_SECONDS,
      });
      const authVersion =
        payload.auth_version === undefined ? 1 : payload.auth_version;

      if (
        typeof payload.sub !== 'string' ||
        !isUUID(payload.sub) ||
        typeof payload.iat !== 'number' ||
        !Number.isSafeInteger(payload.iat) ||
        typeof authVersion !== 'number' ||
        !Number.isSafeInteger(authVersion) ||
        authVersion < 1 ||
        typeof payload.exp !== 'number' ||
        !Number.isSafeInteger(payload.exp) ||
        payload.exp <= payload.iat ||
        payload.token_use !== 'access' ||
        !isRole(payload.role)
      ) {
        throw new Error('Invalid access token payload');
      }

      return {
        sub: payload.sub,
        role: payload.role,
        authVersion,
        issuedAt: payload.iat,
        token_use: 'access',
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<
        Record<string, unknown>
      >(token, {
        secret: this.refreshSecret,
        algorithms: ['HS256'],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        maxAge: REFRESH_TTL_SECONDS,
      });
      const authVersion =
        payload.auth_version === undefined ? 1 : payload.auth_version;

      if (
        typeof payload.sub !== 'string' ||
        !isUUID(payload.sub) ||
        typeof payload.sid !== 'string' ||
        !isUUID(payload.sid) ||
        typeof payload.jti !== 'string' ||
        !isUUID(payload.jti) ||
        typeof payload.iat !== 'number' ||
        !Number.isSafeInteger(payload.iat) ||
        typeof authVersion !== 'number' ||
        !Number.isSafeInteger(authVersion) ||
        authVersion < 1 ||
        typeof payload.exp !== 'number' ||
        !Number.isSafeInteger(payload.exp) ||
        payload.exp <= payload.iat ||
        payload.token_use !== 'refresh'
      ) {
        throw new Error('Invalid refresh token payload');
      }

      return {
        sub: payload.sub,
        sid: payload.sid,
        jti: payload.jti,
        authVersion,
        issuedAt: payload.iat,
        token_use: 'refresh',
        exp: payload.exp,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
