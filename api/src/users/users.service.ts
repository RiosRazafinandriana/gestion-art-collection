import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordResetTokensRepository } from '../auth/password-reset/password-reset-tokens.repository';
import { CurrentUserProfileDto } from './dto/retrieval/current-user-profile.dto';
import { PaginatedUsersRetrievedByStatusDto } from './dto/retrieval/users-retrieved-by-status.dto';
import { QueryClientsByStatusDto } from './dto/retrieval/query-clients-by-status.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { RegistrationDecisionDto } from './dto/validateRegistration/registration-decision.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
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

  async processRegistrationDecision(
    dto: RegistrationDecisionDto,
  ): Promise<void> {
    const { userId, status } = dto;

    await this.usersRepository.processRegistrationDecision(userId, status);
  }
}
