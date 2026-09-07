import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { AuthPrincipal } from '../auth/auth.types';
import { Role } from '../common/auth/role.enum';
import { UsersRepository } from '../users/users.repository';
import {
  ClientsProductsInstancesRepository,
  type ProductCriteria,
} from './client-products-instances.repository';
import {
  ALLOWED_STATUS_TRANSITIONS,
  InstancesStatus,
} from './domain/instances.domain';
import type { PaginatedAdminOrdersDto } from './dto/retrieval/paginated-admin-orders.dto';
import type { QueryAdminOrdersDto } from './dto/retrieval/query-admin-orders.dto';
import type { SupabaseWebhookDto } from './dto/supabase-instance-webhook.dto';

export interface WebhookResult {
  message: string;
  recordId: string;
  createdCount: number;
  alreadyProcessed: boolean;
}

@Injectable()
export class ClientsProductsInstancesService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly instancesRepository: ClientsProductsInstancesRepository,
  ) {}

  async findAdminOrders(
    query: QueryAdminOrdersDto,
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
}
