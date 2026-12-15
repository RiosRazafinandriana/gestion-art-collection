import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UnsupportedMediaTypeException,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { AuthPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/auth/role.enum';
import {
  type AddInstanceImagesResult,
  ClientsProductsInstancesService,
} from './client-products-instances.service';
import {
  MAX_INSTANCE_IMAGES_PER_UPLOAD,
  MAX_INSTANCE_IMAGE_SIZE_BYTES,
  isAllowedInstanceImageMimeType,
  type InstanceImageUpload,
} from './domain/instance-images.domain';
import { ClientCollectionInstanceDetailDto } from './dto/retrieval/client-collection-instance-detail.dto';
import { ClientOrderDetailDto } from './dto/retrieval/client-order-detail.dto';
import { PaginatedAdminOrdersDto } from './dto/retrieval/paginated-admin-orders.dto';
import { PaginatedClientCollectionGroupsDto } from './dto/retrieval/paginated-client-collection-groups.dto';
import { PaginatedClientCollectionDto } from './dto/retrieval/paginated-client-collection.dto';
import { PaginatedClientOrdersDto } from './dto/retrieval/paginated-client-orders.dto';
import {
  QueryClientCollectionDto,
  QueryClientCollectionGroupsDto,
} from './dto/retrieval/query-client-collection.dto';
import { QueryOrdersDto } from './dto/retrieval/query-orders.dto';
import { SupabaseWebhookDto } from './dto/supabase-instance-webhook.dto';
import { UpdateInstanceCustomNameDto } from './dto/update-instance-custom-name.dto';
import { UpdateInstanceStatusDto } from './dto/update-instance-status.dto';
import { WebhookSecretGuard } from './guards/webhook-secret.guard';

@Controller('instances-product')
export class ClientsProductsInstancesController {
  constructor(
    private readonly clientsProductsInstancesService: ClientsProductsInstancesService,
  ) {}

  @Roles(Role.Client)
  @Get('collection/groups')
  async findClientCollectionGroups(
    @Query() query: QueryClientCollectionGroupsDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<PaginatedClientCollectionGroupsDto> {
    return this.clientsProductsInstancesService.findClientCollectionGroups(
      user.userId,
      query,
    );
  }

  @Roles(Role.Client)
  @Get('collection')
  async findClientCollection(
    @Query() query: QueryClientCollectionDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<PaginatedClientCollectionDto> {
    return this.clientsProductsInstancesService.findClientCollection(
      user.userId,
      query,
    );
  }

  @Roles(Role.Admin, Role.Client)
  @Get('orders')
  async findOrders(
    @Query() query: QueryOrdersDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<PaginatedAdminOrdersDto | PaginatedClientOrdersDto> {
    if (user.role === Role.Client) {
      return this.clientsProductsInstancesService.findClientOrders(
        user.userId,
        query,
      );
    }

    return this.clientsProductsInstancesService.findAdminOrders(query);
  }

  @Roles(Role.Client)
  @Get('orders/:id')
  async findClientOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<ClientOrderDetailDto> {
    return this.clientsProductsInstancesService.findClientOrder(
      id,
      user.userId,
    );
  }

  @Roles(Role.Client)
  @Get(':id')
  async findClientCollectionInstance(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<ClientCollectionInstanceDetailDto> {
    return this.clientsProductsInstancesService.findClientCollectionInstance(
      id,
      user.userId,
    );
  }

  @Public()
  @UseGuards(WebhookSecretGuard)
  @Post('webhook')
  createClientsProductsInstances(@Body() payload: SupabaseWebhookDto) {
    return this.clientsProductsInstancesService.processWebhook(payload);
  }

  @Roles(Role.Client)
  @Post(':id/images')
  @UseInterceptors(
    FilesInterceptor('images', MAX_INSTANCE_IMAGES_PER_UPLOAD, {
      limits: {
        fileSize: MAX_INSTANCE_IMAGE_SIZE_BYTES,
        files: MAX_INSTANCE_IMAGES_PER_UPLOAD,
      },
      fileFilter: (_request, file, callback) => {
        if (!isAllowedInstanceImageMimeType(file.mimetype)) {
          callback(
            new UnsupportedMediaTypeException('Unsupported image type'),
            false,
          );
          return;
        }

        callback(null, true);
      },
    }),
  )
  async addImages(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() files: InstanceImageUpload[] | undefined,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<AddInstanceImagesResult> {
    return this.clientsProductsInstancesService.addImages(
      id,
      user.userId,
      files,
    );
  }

  @Roles(Role.Client)
  @Delete(':instanceId/images/:imageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteImage(
    @Param('instanceId', ParseUUIDPipe) instanceId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<void> {
    await this.clientsProductsInstancesService.deleteImage(
      instanceId,
      imageId,
      user.userId,
    );
  }

  @Roles(Role.Client)
  @Patch(':id/custom-name')
  async updateClientCollectionInstanceCustomName(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() request: UpdateInstanceCustomNameDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<{ customName: string | null }> {
    return this.clientsProductsInstancesService.updateCustomName(
      id,
      user.userId,
      request.customName,
    );
  }

  @Roles(Role.Client)
  @Delete('collection/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async archiveClientCollectionInstance(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<void> {
    await this.clientsProductsInstancesService.archiveClientCollectionInstance(
      id,
      user.userId,
    );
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
