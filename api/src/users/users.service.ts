import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AuthSessionsRepository } from '../auth/auth-sessions.repository';
import { PasswordResetTokensRepository } from '../auth/password-reset/password-reset-tokens.repository';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import { ClientManagementStatus } from './client-management-status.enum';
import { CurrentUserProfileDto } from './dto/retrieval/current-user-profile.dto';
import { PaginatedUsersRetrievedByStatusDto } from './dto/retrieval/users-retrieved-by-status.dto';
import { QueryClientsByStatusDto } from './dto/retrieval/query-clients-by-status.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { RegistrationDecisionDto } from './dto/validateRegistration/registration-decision.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly sessionsRepository: AuthSessionsRepository,
    private readonly passwordResetTokensRepository: PasswordResetTokensRepository,
  ) {}

  async getCurrentProfile(userId: string): Promise<CurrentUserProfileDto> {
    const user = await this.usersRepository.findProfileById(userId);

    if (!user || !user.role) {
      throw new NotFoundException('User profile not found');
    }

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
    };
  }

  async updateCurrentProfile(
    userId: string,
    dto: UpdateCurrentUserDto,
  ): Promise<CurrentUserProfileDto> {
    if (
      dto.first_name === undefined &&
      dto.last_name === undefined &&
      dto.email === undefined
    ) {
      throw new BadRequestException('At least one profile field is required');
    }

    if (dto.email !== undefined) {
      await this.passwordResetTokensRepository.deleteForUser(userId);
    }

    const user = await this.usersRepository.updateProfile(userId, {
      firstName: dto.first_name?.trim(),
      lastName: dto.last_name?.trim(),
      email: dto.email?.trim().toLowerCase(),
    });

    if (!user.role) {
      throw new NotFoundException('User profile not found');
    }

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
    };
  }

  async findClientsByStatus(
    queryDto: QueryClientsByStatusDto,
  ): Promise<PaginatedUsersRetrievedByStatusDto> {
    const { statuses, search, page, page_size, sort_by, sort_order } = queryDto;

    const clientsByStatus = await this.usersRepository.findClientsByStatus(
      statuses,
      {
        search,
        page,
        pageSize: page_size,
        sortBy: sort_by,
        sortOrder: sort_order,
      },
    );

    return {
      clients: clientsByStatus.data.map((user) => ({
        id: user.id,
        lastName: user.last_name,
        firstName: user.first_name,
        email: user.email,
        status: user.status,
        createdAt: user.created_at,
        validatedAt: user.validated_at,
      })),
      total: clientsByStatus.count,
      page,
      page_size,
    };
  }

  async updateClientStatus(
    clientId: string,
    status: ClientManagementStatus,
  ): Promise<void> {
    const client = await this.usersRepository.findById(clientId);

    if (!client || client.role !== Role.Client) {
      throw new NotFoundException('Client not found');
    }

    if (
      status !== ClientManagementStatus.Suspended ||
      client.status !== UserStatus.Active
    ) {
      throw new ConflictException('Client cannot be suspended');
    }

    const transitioned = await this.usersRepository.suspendClient(
      client.id,
      client.authVersion,
    );

    if (!transitioned) {
      throw new ConflictException('Client state has changed');
    }

    await this.bestEffortInvalidateCredentials(client.id);
  }

  async processRegistrationDecision(
    dto: RegistrationDecisionDto,
  ): Promise<void> {
    const { userId, status } = dto;

    await this.usersRepository.processRegistrationDecision(userId, status);
  }

  private async bestEffortInvalidateCredentials(userId: string): Promise<void> {
    const results = await Promise.allSettled([
      this.sessionsRepository.revokeAllSessionsForUser(userId),
      this.passwordResetTokensRepository.deleteForUser(userId),
    ]);

    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.error(
          `Unable to finish credential cleanup for client ${userId}`,
          result.reason instanceof Error ? result.reason.stack : undefined,
        );
      }
    }
  }
}
