import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserStatus } from '../../common/auth/user-status.enum';
import { UsersRepository } from '../../users/users.repository';
import { IS_PUBLIC_KEY } from '../auth.constants';
import { AuthTokenService } from '../auth-token.service';
import type { PossiblyAuthenticatedRequest } from '../auth.types';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: AuthTokenService,
    private readonly usersRepository: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<PossiblyAuthenticatedRequest>();

    const token = this.extractBearerToken(request.headers.authorization);
    const payload = await this.tokenService.verifyAccessToken(token);
    const authState = await this.usersRepository.findAuthStateById(payload.sub);

    if (
      authState?.status !== UserStatus.Active ||
      authState.authVersion !== payload.authVersion
    ) {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    request.user = {
      userId: payload.sub,
      role: payload.role,
    };

    return true;
  }

  private extractBearerToken(authorization: string | undefined): string {
    const match = authorization?.match(/^Bearer ([^\s]+)$/i);

    if (!match) {
      throw new UnauthorizedException('Missing or invalid bearer token');
    }

    return match[1];
  }
}
