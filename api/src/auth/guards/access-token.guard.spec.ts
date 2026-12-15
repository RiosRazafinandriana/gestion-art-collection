import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { Role } from '../../common/auth/role.enum';
import { UserStatus } from '../../common/auth/user-status.enum';
import type { UsersRepository } from '../../users/users.repository';
import type { AuthTokenService } from '../auth-token.service';
import { AccessTokenGuard } from './access-token.guard';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';

function createGuard() {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(false),
  };
  const tokenService = {
    verifyAccessToken: jest.fn().mockResolvedValue({
      sub: USER_ID,
      role: Role.Client,
      authVersion: 3,
      issuedAt: 1_790_150_400,
      token_use: 'access',
    }),
  };
  const usersRepository = {
    findAuthStateById: jest.fn(),
  };
  const request: { headers: { authorization: string }; user?: unknown } = {
    headers: { authorization: 'Bearer access-token' },
  };
  const context = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  return {
    request,
    context,
    usersRepository,
    guard: new AccessTokenGuard(
      reflector as unknown as Reflector,
      tokenService as unknown as AuthTokenService,
      usersRepository as unknown as UsersRepository,
    ),
  };
}

describe('AccessTokenGuard auth versioning', () => {
  it('accepts an active account with the matching version', async () => {
    const { guard, context, request, usersRepository } = createGuard();
    usersRepository.findAuthStateById.mockResolvedValue({
      status: UserStatus.Active,
      authVersion: 3,
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ userId: USER_ID, role: Role.Client });
  });

  it('rejects an otherwise valid token after the version changes', async () => {
    const { guard, context, usersRepository } = createGuard();
    usersRepository.findAuthStateById.mockResolvedValue({
      status: UserStatus.Active,
      authVersion: 4,
    });

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
