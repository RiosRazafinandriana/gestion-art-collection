import { Injectable } from '@nestjs/common';
import { PaginatedUsersRetrievedByStatusDto } from './dto/retrieval/users-retrieved-by-status.dto';
import { QueryClientsByStatusDto } from './dto/retrieval/query-clients-by-status.dto';
import { RegistrationDecisionDto } from './dto/validateRegistration/registration-decision.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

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
