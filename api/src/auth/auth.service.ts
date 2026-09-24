import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import { UsersRepository } from '../users/users.repository';
import { AuthSessionsRepository } from './auth-sessions.repository';
import { AuthTokenService } from './auth-token.service';
import type { TokenPair } from './auth.types';
import type { RegisterDto } from './dto/register.dto';
import { PasswordHashService } from './password-hash.service';
import { PasswordResetTokensRepository } from './password-reset/password-reset-tokens.repository';

const INVALID_PASSWORD_HASH =
  '$2b$12$Mypp5M8ouyuK3YYSBmUmxO8VRZs9DGZtxWZ9yP2Id1wvl/ED9.y/S';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly sessionsRepository: AuthSessionsRepository,
    private readonly tokenService: AuthTokenService,
    private readonly passwordHashService: PasswordHashService,
    private readonly passwordResetTokensRepository: PasswordResetTokensRepository,
  ) {}

  async register(request: RegisterDto): Promise<void> {
    const firstName = request.first_name.trim();
    const passwordHash = await this.passwordHashService.hash(request.password);

    await this.usersRepository.createClient({
      lastName: request.last_name.trim(),
      firstName,
      email: request.email.trim().toLowerCase(),
      passwordHash,
    });
  }

  async signIn(
    email: string,
    password: string,
    expectedRole: Role,
  ): Promise<TokenPair> {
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
      user.status !== UserStatus.Active ||
      !user.role ||
      user.role !== expectedRole
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const sessionId = randomUUID();
    const expiresAt = this.tokenService.createRefreshExpirationDate();
    const tokens = await this.tokenService.createTokenPair(
      user.id,
      user.role,
      user.authVersion,
      sessionId,
      expiresAt,
    );

    await this.sessionsRepository.createSession({
      id: sessionId,
      userId: user.id,
      currentTokenHash: this.tokenService.hashRefreshToken(
        tokens.refresh_token,
      ),
      expiresAt,
    });

    return tokens;
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    const user = await this.usersRepository.findById(payload.sub);

    if (
      !user ||
      user.status !== UserStatus.Active ||
      !user.role ||
      user.authVersion !== payload.authVersion
    ) {
      await this.sessionsRepository.revokeSession(payload.sid, payload.sub);
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const expiresAt = new Date(payload.exp * 1000);
    const tokens = await this.tokenService.createTokenPair(
      user.id,
      user.role,
      user.authVersion,
      payload.sid,
      expiresAt,
    );
    const rotated = await this.sessionsRepository.rotateSession({
      id: payload.sid,
      userId: payload.sub,
      currentTokenHash: this.tokenService.hashRefreshToken(refreshToken),
      nextTokenHash: this.tokenService.hashRefreshToken(tokens.refresh_token),
    });

    if (!rotated) {
      await this.sessionsRepository.revokeSession(payload.sid, payload.sub);
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    return tokens;
  }

  async logout(
    refreshToken: string,
    authenticatedUserId: string,
  ): Promise<void> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);

    if (payload.sub !== authenticatedUserId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.sessionsRepository.revokeSession(payload.sid, payload.sub);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.usersRepository.findById(userId);
    const currentPasswordMatches = await this.passwordHashService.matches(
      currentPassword,
      user?.passwordHash ?? INVALID_PASSWORD_HASH,
    );

    if (!user || !currentPasswordMatches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (newPassword === currentPassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const passwordHash = await this.passwordHashService.hash(newPassword);

    await this.usersRepository.updatePassword(
      userId,
      passwordHash,
      user.authVersion,
    );
    await Promise.all([
      this.sessionsRepository.revokeAllSessionsForUser(userId),
      this.passwordResetTokensRepository.deleteForUser(userId),
    ]);
  }
}
