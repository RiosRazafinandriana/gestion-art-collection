import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/auth/role.enum';
import { PaginatedUsersRetrievedByStatusDto } from './dto/retrieval/users-retrieved-by-status.dto';
import { QueryClientsByStatusDto } from './dto/retrieval/query-clients-by-status.dto';
import { UpdateClientStatusDto } from './dto/update-client-status.dto';
import { RegistrationDecisionDto } from './dto/validateRegistration/registration-decision.dto';
import { UsersService } from './users.service';

@Roles(Role.Admin)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('clients')
  async findClientsByStatus(
    @Query() query: QueryClientsByStatusDto,
  ): Promise<PaginatedUsersRetrievedByStatusDto> {
    return await this.usersService.findClientsByStatus(query);
  }

  @Patch('clients/:id/status')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateClientStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientStatusDto,
  ): Promise<void> {
    await this.usersService.updateClientStatus(id, dto.status);
  }

  @Patch()
  @HttpCode(HttpStatus.NO_CONTENT)
  async processRegistrationDecision(
    @Body() dto: RegistrationDecisionDto,
  ): Promise<void> {
    await this.usersService.processRegistrationDecision(dto);
  }
}
