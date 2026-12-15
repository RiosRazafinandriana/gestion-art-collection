import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { Role } from '../common/auth/role.enum';
import { AuthTokenService } from './auth-token.service';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const SESSION_ID = '64c9dc80-4dd5-48fe-b9c0-f60fc3197d19';

function createService() {
  const jwtService = {
    signAsync: jest
      .fn()
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token'),
    verifyAsync: jest.fn(),
  };
  const configService = {
    getOrThrow: jest.fn((key: string) => `${key}-value`),
  };

  return {
    jwtService,
    service: new AuthTokenService(
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    ),
  };
}

describe('AuthTokenService auth versioning', () => {
  it('embeds the current auth version in both token payloads', async () => {
    const { service, jwtService } = createService();
    const refreshExpiresAt = new Date('2026-10-23T08:00:00.000Z');

    await expect(
      service.createTokenPair(
        USER_ID,
        Role.Client,
        7,
        SESSION_ID,
        refreshExpiresAt,
      ),
    ).resolves.toMatchObject({
      access_token: 'access-token',
      refresh_token: 'refresh-token',
    });
    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ auth_version: 7 }),
      expect.any(Object),
    );
    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ auth_version: 7 }),
      expect.any(Object),
    );
  });

  it('returns the version and issue time from a valid access token', async () => {
    const { service, jwtService } = createService();
    jwtService.verifyAsync.mockResolvedValue({
      sub: USER_ID,
      role: Role.Client,
      auth_version: 4,
      token_use: 'access',
      iat: 1_790_150_400,
      exp: 1_790_151_300,
    });

    await expect(service.verifyAccessToken('token')).resolves.toEqual({
      sub: USER_ID,
      role: Role.Client,
      authVersion: 4,
      issuedAt: 1_790_150_400,
      token_use: 'access',
    });
  });

  it('maps a legacy access token without an auth version to version one', async () => {
    const { service, jwtService } = createService();
    jwtService.verifyAsync.mockResolvedValue({
      sub: USER_ID,
      role: Role.Client,
      token_use: 'access',
      iat: 1_790_150_400,
      exp: 1_790_151_300,
    });

    await expect(service.verifyAccessToken('legacy-token')).resolves.toEqual({
      sub: USER_ID,
      role: Role.Client,
      authVersion: 1,
      issuedAt: 1_790_150_400,
      token_use: 'access',
    });
  });

  it('rejects an invalid explicit auth version', async () => {
    const { service, jwtService } = createService();
    jwtService.verifyAsync.mockResolvedValue({
      sub: USER_ID,
      role: Role.Client,
      auth_version: 0,
      token_use: 'access',
      iat: 1_790_150_400,
      exp: 1_790_151_300,
    });

    await expect(service.verifyAccessToken('token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('maps a legacy refresh token without an auth version to version one', async () => {
    const { service, jwtService } = createService();
    jwtService.verifyAsync.mockResolvedValue({
      sub: USER_ID,
      sid: SESSION_ID,
      jti: '0b1fcedd-3104-4cb7-a29c-5a5c85a670d2',
      token_use: 'refresh',
      iat: 1_790_150_400,
      exp: 1_792_742_400,
    });

    await expect(service.verifyRefreshToken('legacy-token')).resolves.toEqual({
      sub: USER_ID,
      sid: SESSION_ID,
      jti: '0b1fcedd-3104-4cb7-a29c-5a5c85a670d2',
      authVersion: 1,
      issuedAt: 1_790_150_400,
      token_use: 'refresh',
      exp: 1_792_742_400,
    });
  });
});
