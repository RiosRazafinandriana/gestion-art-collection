import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/auth/role.enum';
import { ClientsProductsInstancesService } from './client-products-instances.service';
import { PaginatedAdminOrdersDto } from './dto/retrieval/paginated-admin-orders.dto';
import { QueryAdminOrdersDto } from './dto/retrieval/query-admin-orders.dto';
import { SupabaseWebhookDto } from './dto/supabase-instance-webhook.dto';
import { UpdateInstanceStatusDto } from './dto/update-instance-status.dto';
import { WebhookSecretGuard } from './guards/webhook-secret.guard';

@Controller('instances-product')
export class ClientsProductsInstancesController {
  constructor(
    private readonly clientsProductsInstancesService: ClientsProductsInstancesService,
  ) {}

  @Roles(Role.Admin)
  @Get()
  async findAdminOrders(
    @Query() query: QueryAdminOrdersDto,
  ): Promise<PaginatedAdminOrdersDto> {
    return this.clientsProductsInstancesService.findAdminOrders(query);
  }

  @Public()
  @UseGuards(WebhookSecretGuard)
  @Post('webhook')
  createClientsProductsInstances(@Body() payload: SupabaseWebhookDto) {
    return this.clientsProductsInstancesService.processWebhook(payload);
  }

  @Roles(Role.Admin, Role.Client)
  @Patch(':id/status')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateClientsProductsInstancesStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() request: UpdateInstanceStatusDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<void> {
    await this.clientsProductsInstancesService.updateStatus(
      id,
      request.status,
      user,
    );
  }
}
