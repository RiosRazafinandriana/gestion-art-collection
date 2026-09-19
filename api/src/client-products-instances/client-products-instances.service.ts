import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthPrincipal } from '../auth/auth.types';
import { Role } from '../common/auth/role.enum';
import { UsersRepository } from '../users/users.repository';
import { ClientProductInstanceImagesStorage } from './client-product-instance-images.storage';
import {
  ClientsProductsInstancesRepository,
  type ProductCriteria,
} from './client-products-instances.repository';
import {
  MAX_INSTANCE_IMAGES_PER_UPLOAD,
  MAX_INSTANCE_IMAGE_SIZE_BYTES,
  isAllowedInstanceImageMimeType,
  type InstanceImageMimeType,
  type InstanceImageUpload,
} from './domain/instance-images.domain';
import {
  ALLOWED_STATUS_TRANSITIONS,
  InstancesStatus,
} from './domain/instances.domain';
import type { PaginatedAdminOrdersDto } from './dto/retrieval/paginated-admin-orders.dto';
import type { ClientCollectionInstanceDetailDto } from './dto/retrieval/client-collection-instance-detail.dto';
import type { ClientOrderDetailDto } from './dto/retrieval/client-order-detail.dto';
import type { PaginatedClientCollectionGroupsDto } from './dto/retrieval/paginated-client-collection-groups.dto';
import type { PaginatedClientCollectionDto } from './dto/retrieval/paginated-client-collection.dto';
import type { PaginatedClientOrdersDto } from './dto/retrieval/paginated-client-orders.dto';
import type {
  QueryClientCollectionDto,
  QueryClientCollectionGroupsDto,
} from './dto/retrieval/query-client-collection.dto';
import type { QueryOrdersDto } from './dto/retrieval/query-orders.dto';
import type { SupabaseWebhookDto } from './dto/supabase-instance-webhook.dto';

export interface WebhookResult {
  message: string;
  recordId: string;
  createdCount: number;
  alreadyProcessed: boolean;
}

export interface InstanceImageDto {
  id: string;
  url: string;
  createdAt: string;
}

export interface AddInstanceImagesResult {
  images: InstanceImageDto[];
}

interface PreparedImage {
  file: InstanceImageUpload;
  mimeType: InstanceImageMimeType;
  storagePath: string;
}

@Injectable()
export class ClientsProductsInstancesService {
  private readonly logger = new Logger(ClientsProductsInstancesService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly instancesRepository: ClientsProductsInstancesRepository,
    private readonly imagesStorage: ClientProductInstanceImagesStorage,
  ) {}

  async findClientCollection(
    clientId: string,
    query: QueryClientCollectionDto,
  ): Promise<PaginatedClientCollectionDto> {
    const { product_id, search, page, page_size, sort_by, sort_order } = query;
    const result = await this.instancesRepository.findClientCollection(
      clientId,
      {
        productId: product_id,
        search,
        page,
        pageSize: page_size,
        sortBy: sort_by,
        sortOrder: sort_order,
      },
    );
    const storagePaths = result.data.flatMap((instance) =>
      instance.images.map((image) => image.storage_path),
    );
    const signedUrls = await this.imagesStorage.createSignedUrls(storagePaths);

    return {
      collection: result.data.map((instance) => ({
        ...instance,
        images: instance.images.map((image) => ({
          id: image.id,
          url: this.getSignedUrl(signedUrls, image.storage_path),
          created_at: image.created_at,
        })),
      })),
      total: result.count,
      page,
      page_size,
    };
  }

  async findClientCollectionInstance(
    instanceId: string,
    clientId: string,
  ): Promise<ClientCollectionInstanceDetailDto> {
    const instance =
      await this.instancesRepository.findClientCollectionInstanceById(
        instanceId,
        clientId,
      );

    if (!instance) {
      throw new NotFoundException('Instance not found');
    }

    const signedUrls = await this.imagesStorage.createSignedUrls(
      instance.images.map((image) => image.storage_path),
    );

    return {
      id: instance.id,
      customName: instance.custom_name,
      status: instance.status,
      createdAt: instance.created_at,
      product: {
        id: instance.product.id,
        name: instance.product.name,
        description: instance.product.description,
        imageUrl: instance.product.image_url,
      },
      images: instance.images.map((image) => ({
        id: image.id,
        url: this.getSignedUrl(signedUrls, image.storage_path),
        createdAt: image.created_at,
      })),
    };
  }

  async findClientCollectionGroups(
    clientId: string,
    query: QueryClientCollectionGroupsDto,
  ): Promise<PaginatedClientCollectionGroupsDto> {
    const { search, page, page_size, sort_by, sort_order } = query;
    const result = await this.instancesRepository.findClientCollectionGroups(
      clientId,
      {
        search,
        page,
        pageSize: page_size,
        sortBy: sort_by,
        sortOrder: sort_order,
      },
    );

    return {
      groups: result.data.map((group) => ({
        product: {
          id: group.product.id,
          name: group.product.name,
          imageUrl: group.product.image_url,
        },
        quantity: group.quantity,
        latestAddedAt: group.latest_created_at,
      })),
      totalGroups: result.count,
      totalItems: result.totalItems,
      page,
      pageSize: page_size,
    };
  }

  async addImages(
    instanceId: string,
    clientId: string,
    files: InstanceImageUpload[] | undefined,
  ): Promise<AddInstanceImagesResult> {
    const instance = await this.instancesRepository.findById(
      instanceId,
      clientId,
    );

    if (!instance) {
      throw new NotFoundException('Instance not found');
    }

    if (
      instance.status !== InstancesStatus.ACTIVE ||
      instance.archived_at !== null
    ) {
      throw new ConflictException('Instance is not available');
    }

    const preparedImages = this.prepareImages(instanceId, clientId, files);
    const uploadResults = await Promise.allSettled(
      preparedImages.map((image) =>
        this.imagesStorage.upload(
          image.storagePath,
          image.file.buffer,
          image.mimeType,
        ),
      ),
    );
    const uploadedPaths = preparedImages
      .filter((_image, index) => uploadResults[index].status === 'fulfilled')
      .map((image) => image.storagePath);

    if (uploadResults.some((result) => result.status === 'rejected')) {
      await this.cleanupUploadedImages(uploadedPaths);
      throw new InternalServerErrorException('Unable to upload images');
    }

    const storagePaths = preparedImages.map((image) => image.storagePath);
    let signedUrls: Map<string, string>;

    try {
      signedUrls = await this.imagesStorage.createSignedUrls(storagePaths);
    } catch (error) {
      await this.cleanupUploadedImages(storagePaths);
      throw error;
    }

    try {
      const images = await this.instancesRepository.insertImages(
        instanceId,
        storagePaths,
      );

      return {
        images: images.map((image) => ({
          id: image.id,
          url: this.getSignedUrl(signedUrls, image.storage_path),
          createdAt: image.created_at,
        })),
      };
    } catch (error) {
      await this.cleanupUploadedImages(storagePaths);
      throw error;
    }
  }

  async deleteImage(
    instanceId: string,
    imageId: string,
    clientId: string,
  ): Promise<void> {
    const image = await this.instancesRepository.findOwnedImage(
      imageId,
      instanceId,
      clientId,
    );

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (
      image.instanceStatus !== InstancesStatus.ACTIVE ||
      image.instanceArchivedAt !== null
    ) {
      throw new ConflictException('Instance is not available');
    }

    await this.imagesStorage.remove([image.storage_path]);
    const deleted = await this.instancesRepository.deleteImage(
      imageId,
      instanceId,
    );

    if (!deleted) {
      throw new NotFoundException('Image not found');
    }
  }

  async findAdminOrders(
    query: QueryOrdersDto,
  ): Promise<PaginatedAdminOrdersDto> {
    const { statuses, search, page, page_size, sort_by, sort_order } = query;
    const result = await this.instancesRepository.findAdminOrders({
      statuses,
      search,
      page,
      pageSize: page_size,
      sortBy: sort_by,
      sortOrder: sort_order,
    });

    return {
      orders: result.data.map((order) => ({
        id: order.id,
        client: {
          id: order.client.id,
          firstName: order.client.first_name,
          lastName: order.client.last_name,
          email: order.client.email,
        },
        product: {
          id: order.product.id,
          name: order.product.name,
          price: order.product.price,
        },
        status: order.status,
        createdAt: order.created_at,
      })),
      total: result.count,
      page,
      page_size,
      statusCounts: result.statusCounts,
    };
  }

  async findClientOrders(
    clientId: string,
    query: QueryOrdersDto,
  ): Promise<PaginatedClientOrdersDto> {
    const { statuses, search, page, page_size, sort_by, sort_order } = query;
    const result = await this.instancesRepository.findClientOrders(clientId, {
      statuses,
      search,
      page,
      pageSize: page_size,
      sortBy: sort_by,
      sortOrder: sort_order,
    });

    return {
      orders: result.data.map((order) => ({
        id: order.id,
        product: {
          id: order.product.id,
          name: order.product.name,
          price: order.product.price,
          imageUrl: order.product.image_url,
        },
        status: order.status,
        createdAt: order.created_at,
      })),
      total: result.count,
      page,
      page_size,
      statusCounts: result.statusCounts,
    };
  }

  async findClientOrder(
    instanceId: string,
    clientId: string,
  ): Promise<ClientOrderDetailDto> {
    const order = await this.instancesRepository.findClientOrderById(
      instanceId,
      clientId,
    );

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return {
      id: order.id,
      status: order.status,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      product: {
        id: order.product.id,
        name: order.product.name,
        description: order.product.description,
        price: order.product.price,
        imageUrl: order.product.image_url,
      },
    };
  }

  async processWebhook(payload: SupabaseWebhookDto): Promise<WebhookResult> {
    if (payload.type !== 'INSERT') {
      return {
        message: 'Event ignored (non-INSERT)',
        recordId: payload.record.id,
        createdCount: 0,
        alreadyProcessed: false,
      };
    }

    const alreadyProcessed = await this.instancesRepository.hasProcessedRecord(
      payload.record.id,
    );

    if (alreadyProcessed) {
      return this.toAlreadyProcessedResult(payload.record.id);
    }

    const clientId = await this.usersRepository.findActiveClientIdByEmail(
      payload.record.client_email.trim().toLowerCase(),
    );

    if (!clientId) {
      throw new UnprocessableEntityException('Active client not found');
    }

    const criteria: ProductCriteria[] = payload.record.lignes.map((line) => ({
      name: line.nom,
      price: line.prixAriary,
      categoryName: line.famille,
    }));

    const products = await this.instancesRepository.findProducts(criteria);

    const productsByCriteria = new Map(
      products.map((product) => [this.toCriteriaKey(product), product.id]),
    );

    const productIds = criteria.map((item) => {
      const productId = productsByCriteria.get(this.toCriteriaKey(item));

      if (!productId) {
        throw new UnprocessableEntityException('Product not found');
      }

      return productId;
    });

    const creationResult = await this.instancesRepository.createInstances(
      clientId,
      productIds,
      payload.record.id,
    );

    if (creationResult === 'already_processed') {
      return this.toAlreadyProcessedResult(payload.record.id);
    }

    return {
      message: 'Client product instances created',
      recordId: payload.record.id,
      createdCount: productIds.length,
      alreadyProcessed: false,
    };
  }

  async archiveClientCollectionInstance(
    instanceId: string,
    clientId: string,
  ): Promise<void> {
    const instance = await this.instancesRepository.findById(
      instanceId,
      clientId,
    );

    if (!instance) {
      throw new NotFoundException('Instance not found');
    }

    if (instance.archived_at !== null) {
      return;
    }

    if (instance.status !== InstancesStatus.ACTIVE) {
      throw new ConflictException('Only active instances can be archived');
    }

    const archived = await this.instancesRepository.archiveOwnedActiveInstance(
      instanceId,
      clientId,
      new Date().toISOString(),
    );

    if (archived) {
      return;
    }

    const currentInstance = await this.instancesRepository.findById(
      instanceId,
      clientId,
    );

    if (!currentInstance) {
      throw new NotFoundException('Instance not found');
    }

    if (currentInstance.archived_at !== null) {
      return;
    }

    throw new ConflictException('Instance state has changed');
  }

  async updateCustomName(
    instanceId: string,
    clientId: string,
    customName: string | null,
  ): Promise<{ customName: string | null }> {
    const instance = await this.instancesRepository.findById(
      instanceId,
      clientId,
    );

    if (!instance) {
      throw new NotFoundException('Instance not found');
    }

    if (
      instance.status !== InstancesStatus.ACTIVE ||
      instance.archived_at !== null
    ) {
      throw new ConflictException('Instance is not available');
    }

    const updated = await this.instancesRepository.updateCustomName(
      instanceId,
      clientId,
      customName,
    );

    if (!updated) {
      throw new ConflictException('Instance state has changed');
    }

    return { customName };
  }

  async updateStatus(
    instanceId: string,
    targetStatus: InstancesStatus,
    actor: AuthPrincipal,
  ): Promise<void> {
    const clientId = actor.role === Role.Client ? actor.userId : undefined;
    const instance = await this.instancesRepository.findById(
      instanceId,
      clientId,
    );

    if (!instance) {
      throw new NotFoundException('Instance not found');
    }

    const allowedStatuses =
      ALLOWED_STATUS_TRANSITIONS[actor.role][instance.status];

    if (!allowedStatuses.includes(targetStatus)) {
      throw new ConflictException('Status transition is not allowed');
    }

    const updated = await this.instancesRepository.updateStatus(
      instanceId,
      instance.status,
      targetStatus,
      clientId,
    );

    if (!updated) {
      throw new ConflictException('Instance status has changed');
    }
  }

  private toAlreadyProcessedResult(recordId: string): WebhookResult {
    return {
      message: 'Webhook already processed',
      recordId,
      createdCount: 0,
      alreadyProcessed: true,
    };
  }

  private toCriteriaKey(criteria: ProductCriteria): string {
    return JSON.stringify([
      criteria.name,
      criteria.price,
      criteria.categoryName,
    ]);
  }

  private prepareImages(
    instanceId: string,
    clientId: string,
    files: InstanceImageUpload[] | undefined,
  ): PreparedImage[] {
    if (!files?.length) {
      throw new BadRequestException('At least one image is required');
    }

    if (files.length > MAX_INSTANCE_IMAGES_PER_UPLOAD) {
      throw new BadRequestException('Too many images');
    }

    return files.map((file) => {
      if (file.size > MAX_INSTANCE_IMAGE_SIZE_BYTES) {
        throw new PayloadTooLargeException('Image is too large');
      }

      if (!isAllowedInstanceImageMimeType(file.mimetype)) {
        throw new UnsupportedMediaTypeException('Unsupported image type');
      }

      const extension = this.detectImageExtension(file);

      if (!extension) {
        throw new UnsupportedMediaTypeException('Invalid image content');
      }

      return {
        file,
        mimeType: file.mimetype,
        storagePath: `clients/${clientId}/instances/${instanceId}/${randomUUID()}.${extension}`,
      };
    });
  }

  private detectImageExtension(file: InstanceImageUpload): string | null {
    const { buffer, mimetype } = file;

    if (
      mimetype === 'image/jpeg' &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return 'jpg';
    }

    if (
      mimetype === 'image/png' &&
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
      return 'png';
    }

    if (
      mimetype === 'image/webp' &&
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }

    return null;
  }

  private getSignedUrl(
    signedUrls: Map<string, string>,
    storagePath: string,
  ): string {
    const signedUrl = signedUrls.get(storagePath);

    if (!signedUrl) {
      throw new InternalServerErrorException('Signed image URL is unavailable');
    }

    return signedUrl;
  }

  private async cleanupUploadedImages(storagePaths: string[]): Promise<void> {
    try {
      await this.imagesStorage.remove(storagePaths);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown cleanup error';
      this.logger.error(`Unable to clean up uploaded images: ${message}`);
    }
  }
}
