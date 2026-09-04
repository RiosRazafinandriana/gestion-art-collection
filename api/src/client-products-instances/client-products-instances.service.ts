import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { UsersRepository } from '../users/users.repository';
import {
  ClientsProductsInstancesRepository,
  type ProductCriteria,
} from './client-products-instances.repository';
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
