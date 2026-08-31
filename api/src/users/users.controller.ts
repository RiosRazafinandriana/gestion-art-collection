import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Query,
} from '@nestjs/common';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/common/auth/role.enum';
import { PaginatedUsersRetrievedByStatusDto } from './dto/retrieval/users-retrieved-by-status.dto';
import { QueryClientsByStatusDto } from './dto/retrieval/query-clients-by-status.dto';
import { RegistrationDecisionDto } from './dto/validateRegistration/registration-decision.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(Role.Admin)
  @Get('clients')
  async findClientsByStatus(
    @Query() query: QueryClientsByStatusDto,
  ): Promise<PaginatedUsersRetrievedByStatusDto> {
    return await this.usersService.findClientsByStatus(query);
  }

  @Roles(Role.Admin)
  @Patch()
  @HttpCode(HttpStatus.NO_CONTENT)
  async processRegistrationDecision(
    @Body() dto: RegistrationDecisionDto,
  ): Promise<void> {
    await this.usersService.processRegistrationDecision(dto);
  }
}
