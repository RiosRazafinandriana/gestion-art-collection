import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT } from '../config/supabase.provider';
import { InstancesStatus } from './domain/instances.domain';

const UNIQUE_VIOLATION_CODE = '23505';

export interface ProductCriteria {
  name: string;
  price: number;
  categoryName: string;
}

export interface ProductRecord extends ProductCriteria {
  id: string;
}

export type CreateInstancesResult = 'created' | 'already_processed';

export interface InstanceRecord {
  status: InstancesStatus;
}

interface ProductRow {
  id: string;
  name: string;
  price: number;
  medusa_collection_categories: { name: string };
}

@Injectable()
export class ClientsProductsInstancesRepository {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async hasProcessedRecord(sourceRecordId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .select('id')
      .eq('source_record_id', sourceRecordId)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to check webhook processing status',
      );
    }

    return data !== null;
  }

  async findProducts(criteria: ProductCriteria[]): Promise<ProductRecord[]> {
    if (criteria.length === 0) {
      return [];
    }

    const names = [...new Set(criteria.map((item) => item.name))];
    const prices = [...new Set(criteria.map((item) => item.price))];
    const categoryNames = [
      ...new Set(criteria.map((item) => item.categoryName)),
    ];

    const { data, error } = await this.supabase
      .from('medusa_collection_products')
      .select('id, name, price, medusa_collection_categories!inner(name)')
      .in('name', names)
      .in('price', prices)
      .in('medusa_collection_categories.name', categoryNames);

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve products');
    }

    const products = (data ?? []) as unknown as ProductRow[];

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      categoryName: product.medusa_collection_categories.name,
    }));
  }

  async createInstances(
    clientId: string,
    productIds: string[],
    sourceRecordId: string,
  ): Promise<CreateInstancesResult> {
    const { error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .insert(
        productIds.map((productId, sourceLineIndex) => ({
          client_id: clientId,
          product_id: productId,
          source_record_id: sourceRecordId,
          source_line_index: sourceLineIndex,
        })),
      );

    if (error?.code === UNIQUE_VIOLATION_CODE) {
      return 'already_processed';
    }

    if (error) {
      throw new InternalServerErrorException(
        'Unable to create client product instances',
      );
    }

    return 'created';
  }

  async findById(
    id: string,
    clientId?: string,
  ): Promise<InstanceRecord | null> {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .select('status')
      .eq('id', id);

    if (clientId) {
      query = query.eq('client_id', clientId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve instance');
    }

    if (!data) {
      return null;
    }

    return { status: data.status as InstancesStatus };
  }

  async updateStatus(
    id: string,
    currentStatus: InstancesStatus,
    targetStatus: InstancesStatus,
    clientId?: string,
  ): Promise<boolean> {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .update({
        status: targetStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('status', currentStatus);

    if (clientId) {
      query = query.eq('client_id', clientId);
    }

    const { data, error } = await query.select('id').maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to update instance status',
      );
    }

    return data !== null;
  }
}
