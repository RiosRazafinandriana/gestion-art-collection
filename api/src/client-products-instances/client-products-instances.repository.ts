import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import { SUPABASE_CLIENT } from '../config/supabase.provider';
import { InstancesStatus } from './domain/instances.domain';
import {
  OrdersSortBy,
  OrdersSortOrder,
} from './dto/retrieval/query-orders.dto';
import {
  ClientCollectionSortBy,
  ClientCollectionSortOrder,
} from './dto/retrieval/query-client-collection.dto';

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
  archived_at: string | null;
}

export interface InstanceImageRecord {
  id: string;
  storage_path: string;
  created_at: string;
}

export interface OwnedInstanceImageRecord {
  id: string;
  storage_path: string;
  instanceStatus: InstancesStatus;
  instanceArchivedAt: string | null;
}

export interface ClientCollectionRecord {
  id: string;
  custom_name: string | null;
  status: InstancesStatus;
  created_at: string;
  product: {
    id: string;
    name: string;
    price: number;
    image_url: string | null;
  };
  images: InstanceImageRecord[];
}

export interface ClientCollectionInstanceDetailRecord {
  id: string;
  custom_name: string | null;
  status: InstancesStatus;
  created_at: string;
  product: {
    id: string;
    name: string;
    description: string | null;
    image_url: string | null;
  };
  images: InstanceImageRecord[];
}

export interface ClientCollectionResult {
  data: ClientCollectionRecord[];
  count: number;
}

export interface ClientCollectionGroupRecord {
  product: {
    id: string;
    name: string;
    image_url: string | null;
  };
  quantity: number;
  latest_created_at: string;
}

export interface ClientCollectionGroupsResult {
  data: ClientCollectionGroupRecord[];
  count: number;
  totalItems: number;
}

export interface FindClientCollectionGroupsOptions {
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: ClientCollectionSortBy;
  sortOrder?: ClientCollectionSortOrder;
}

export interface FindClientCollectionOptions extends FindClientCollectionGroupsOptions {
  productId?: string;
}

export interface AdminOrderRecord {
  id: string;
  status: InstancesStatus;
  created_at: string;
  client: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  product: {
    id: string;
    name: string;
    price: number;
  };
}

export interface AdminOrdersResult {
  data: AdminOrderRecord[];
  count: number;
  statusCounts: Record<InstancesStatus, number>;
}

export interface FindOrdersOptions {
  statuses?: InstancesStatus[];
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: OrdersSortBy;
  sortOrder?: OrdersSortOrder;
}

export interface ClientOrderRecord {
  id: string;
  status: InstancesStatus;
  created_at: string;
  product: {
    id: string;
    name: string;
    price: number;
    image_url: string | null;
  };
}

export interface ClientOrderDetailRecord {
  id: string;
  status: InstancesStatus;
  created_at: string;
  updated_at: string | null;
  product: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
  };
}

export interface ClientOrdersResult {
  data: ClientOrderRecord[];
  count: number;
  statusCounts: Record<InstancesStatus, number>;
}

interface ProductRow {
  id: string;
  name: string;
  price: number;
  medusa_collection_categories: { name: string };
}

interface OwnedInstanceImageRow {
  id: string;
  storage_path: string;
  instance: {
    status: InstancesStatus;
    archived_at: string | null;
  };
}

const ADMIN_ORDER_SELECTION = `
  id,
  status,
  created_at,
  client:medusa_collection_users!inner(
    id,
    first_name,
    last_name,
    email,
    status,
    role:medusa_collection_roles!inner(name)
  ),
  product:medusa_collection_products!inner(
    id,
    name,
    price
  )
`;

const ADMIN_ORDER_COUNT_SELECTION = `
  id,
  client:medusa_collection_users!inner(
    id,
    status,
    role:medusa_collection_roles!inner(name)
  )
`;

const CLIENT_ORDER_SELECTION = `
  id,
  status,
  created_at,
  product:medusa_collection_products!inner(
    id,
    name,
    price,
    image_url
  )
`;

const CLIENT_ORDER_COUNT_SELECTION = `
  id,
  product:medusa_collection_products!inner(name)
`;

const CLIENT_ORDER_DETAIL_SELECTION = `
  id,
  status,
  created_at,
  updated_at,
  product:medusa_collection_products!inner(
    id,
    name,
    description,
    price,
    image_url
  )
`;

const CLIENT_COLLECTION_SELECTION = `
  id,
  custom_name,
  status,
  created_at,
  product:medusa_collection_products!inner(
    id,
    name,
    price,
    image_url
  ),
  product_search:medusa_collection_products(),
  images:medusa_collection_client_product_instance_images(
    id,
    storage_path,
    created_at
  )
`;

const CLIENT_COLLECTION_INSTANCE_DETAIL_SELECTION = `
  id,
  custom_name,
  status,
  created_at,
  product:medusa_collection_products!inner(
    id,
    name,
    description,
    image_url
  ),
  images:medusa_collection_client_product_instance_images(
    id,
    storage_path,
    created_at
  )
`;

const CLIENT_COLLECTION_COUNT_SELECTION = `
  id,
  product_search:medusa_collection_products()
`;

const CLIENT_COLLECTION_GROUP_SELECTION = `
  id,
  created_at,
  product:medusa_collection_products!inner(
    id,
    name,
    image_url
  )
`;

interface ClientCollectionGroupSourceRecord {
  id: string;
  created_at: string;
  product: {
    id: string;
    name: string;
    image_url: string | null;
  };
}

const CLIENT_COLLECTION_GROUP_BATCH_SIZE = 1000;

@Injectable()
export class ClientsProductsInstancesRepository {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async findClientCollection(
    clientId: string,
    options: FindClientCollectionOptions,
  ): Promise<ClientCollectionResult> {
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 20;
    const sortBy = options.sortBy ?? ClientCollectionSortBy.CreatedAt;
    const ascending =
      (options.sortOrder ?? ClientCollectionSortOrder.Descending) ===
      ClientCollectionSortOrder.Ascending;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = this.createFilteredClientCollectionQuery(
      CLIENT_COLLECTION_SELECTION,
      { count: 'exact' },
      clientId,
      options.search,
      options.productId,
    )
      .order('created_at', {
        ascending: false,
        referencedTable: 'images',
      })
      .order('id', {
        ascending: false,
        referencedTable: 'images',
      });

    if (sortBy === ClientCollectionSortBy.CreatedAt) {
      query = query
        .order('created_at', { ascending })
        .order('id', { ascending });
    }

    const { data, error, count } = await query.range(from, to);

    if (error) {
      if (error.code === 'PGRST103') {
        const count = await this.countFilteredClientCollection(
          clientId,
          options.search,
          options.productId,
        );

        return { data: [], count };
      }

      throw new InternalServerErrorException('Unable to retrieve collection');
    }

    return {
      data: (data ?? []) as unknown as ClientCollectionRecord[],
      count: count ?? 0,
    };
  }

  async findClientCollectionInstanceById(
    id: string,
    clientId: string,
  ): Promise<ClientCollectionInstanceDetailRecord | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .select(CLIENT_COLLECTION_INSTANCE_DETAIL_SELECTION)
      .eq('id', id)
      .eq('client_id', clientId)
      .eq('status', InstancesStatus.ACTIVE)
      .is('archived_at', null)
      .order('created_at', {
        ascending: false,
        referencedTable: 'images',
      })
      .order('id', {
        ascending: false,
        referencedTable: 'images',
      })
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve collection instance',
      );
    }

    return data as unknown as ClientCollectionInstanceDetailRecord | null;
  }

  async findClientOrderById(
    id: string,
    clientId: string,
  ): Promise<ClientOrderDetailRecord | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .select(CLIENT_ORDER_DETAIL_SELECTION)
      .eq('id', id)
      .eq('client_id', clientId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve client order');
    }

    return data as unknown as ClientOrderDetailRecord | null;
  }

  async findClientCollectionGroups(
    clientId: string,
    options: FindClientCollectionGroupsOptions,
  ): Promise<ClientCollectionGroupsResult> {
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 20;
    const sortOrder = options.sortOrder ?? ClientCollectionSortOrder.Descending;
    const totalItems = await this.countClientCollectionGroupItems(
      clientId,
      options.search,
    );
    const batchCount = Math.ceil(
      totalItems / CLIENT_COLLECTION_GROUP_BATCH_SIZE,
    );
    const batchResults = await Promise.all(
      Array.from({ length: batchCount }, (_value, index) =>
        this.findClientCollectionGroupBatch(
          clientId,
          options.search,
          index * CLIENT_COLLECTION_GROUP_BATCH_SIZE,
          (index + 1) * CLIENT_COLLECTION_GROUP_BATCH_SIZE - 1,
        ),
      ),
    );
    const groupedProducts = new Map<string, ClientCollectionGroupRecord>();

    for (const instance of batchResults.flat()) {
      const currentGroup = groupedProducts.get(instance.product.id);

      if (!currentGroup) {
        groupedProducts.set(instance.product.id, {
          product: instance.product,
          quantity: 1,
          latest_created_at: instance.created_at,
        });
        continue;
      }

      currentGroup.quantity += 1;

      if (instance.created_at > currentGroup.latest_created_at) {
        currentGroup.latest_created_at = instance.created_at;
      }
    }

    const groups = [...groupedProducts.values()].sort((left, right) => {
      const dateComparison = left.latest_created_at.localeCompare(
        right.latest_created_at,
      );
      const directionalDateComparison =
        sortOrder === ClientCollectionSortOrder.Ascending
          ? dateComparison
          : -dateComparison;

      return (
        directionalDateComparison ||
        left.product.id.localeCompare(right.product.id)
      );
    });
    const from = (page - 1) * pageSize;

    return {
      data: groups.slice(from, from + pageSize),
      count: groups.length,
      totalItems,
    };
  }

  private async countClientCollectionGroupItems(
    clientId: string,
    search?: string,
  ): Promise<number> {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .select('id, product:medusa_collection_products!inner(name)', {
        count: 'exact',
        head: true,
      })
      .eq('client_id', clientId)
      .eq('status', InstancesStatus.ACTIVE)
      .is('archived_at', null);

    if (search) {
      query = query.ilike('product.name', `%${search}%`);
    }

    const { count, error } = await query;

    if (error) {
      throw new InternalServerErrorException(
        'Unable to count collection groups',
      );
    }

    return count ?? 0;
  }

  private async findClientCollectionGroupBatch(
    clientId: string,
    search: string | undefined,
    from: number,
    to: number,
  ): Promise<ClientCollectionGroupSourceRecord[]> {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .select(CLIENT_COLLECTION_GROUP_SELECTION)
      .eq('client_id', clientId)
      .eq('status', InstancesStatus.ACTIVE)
      .is('archived_at', null);

    if (search) {
      query = query.ilike('product.name', `%${search}%`);
    }

    const { data, error } = await query
      .order('id', { ascending: true })
      .range(from, to);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve collection groups',
      );
    }

    return (data ?? []) as unknown as ClientCollectionGroupSourceRecord[];
  }

  private createFilteredClientCollectionQuery(
    selection: string,
    selectOptions: { count: 'exact'; head?: boolean },
    clientId: string,
    search?: string,
    productId?: string,
  ) {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .select(selection, selectOptions)
      .eq('client_id', clientId)
      .eq('status', InstancesStatus.ACTIVE)
      .is('archived_at', null);

    if (productId) {
      query = query.eq('product_id', productId);
    }

    if (search) {
      const term = `%${search}%`;

      if (productId) {
        return query.ilike('custom_name', term);
      }

      const escapedTerm = term.replaceAll('\\', '\\\\').replaceAll('"', '\\"');

      query = query
        .ilike('product_search.name', term)
        .or(
          `custom_name.ilike."${escapedTerm}",and(custom_name.is.null,product_search.not.is.null)`,
        );
    }

    return query;
  }

  private async countFilteredClientCollection(
    clientId: string,
    search?: string,
    productId?: string,
  ): Promise<number> {
    const { count, error } = await this.createFilteredClientCollectionQuery(
      CLIENT_COLLECTION_COUNT_SELECTION,
      { count: 'exact', head: true },
      clientId,
      search,
      productId,
    );

    if (error) {
      throw new InternalServerErrorException('Unable to count collection');
    }

    return count ?? 0;
  }

  async insertImages(
    instanceId: string,
    storagePaths: string[],
  ): Promise<InstanceImageRecord[]> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance_images')
      .insert(
        storagePaths.map((storagePath) => ({
          instance_id: instanceId,
          storage_path: storagePath,
        })),
      )
      .select('id, storage_path, created_at');

    if (error || data?.length !== storagePaths.length) {
      throw new InternalServerErrorException('Unable to save images');
    }

    return data;
  }

  async findOwnedImage(
    imageId: string,
    instanceId: string,
    clientId: string,
  ): Promise<OwnedInstanceImageRecord | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance_images')
      .select(
        `
          id,
          storage_path,
          instance:medusa_collection_client_product_instance!inner(
            status,
            archived_at,
            client_id
          )
        `,
      )
      .eq('id', imageId)
      .eq('instance_id', instanceId)
      .eq('instance.client_id', clientId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve image');
    }

    const image = data as unknown as OwnedInstanceImageRow | null;

    if (!image) {
      return null;
    }

    return {
      id: image.id,
      storage_path: image.storage_path,
      instanceStatus: image.instance.status,
      instanceArchivedAt: image.instance.archived_at,
    };
  }

  async deleteImage(imageId: string, instanceId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance_images')
      .delete()
      .eq('id', imageId)
      .eq('instance_id', instanceId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to delete image');
    }

    return data !== null;
  }

  async findAdminOrders(
    options: FindOrdersOptions,
  ): Promise<AdminOrdersResult> {
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 20;
    const sortBy = options.sortBy ?? OrdersSortBy.CreatedAt;
    const ascending =
      (options.sortOrder ?? OrdersSortOrder.Descending) ===
      OrdersSortOrder.Ascending;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let pageQuery = this.createFilteredAdminOrdersQuery(
      ADMIN_ORDER_SELECTION,
      { count: 'exact' },
      options.search,
      options.statuses,
    );

    pageQuery =
      sortBy === OrdersSortBy.Id
        ? pageQuery.order('id', { ascending })
        : pageQuery
            .order('created_at', { ascending })
            .order('id', { ascending });

    const [pageResult, statusCounts] = await Promise.all([
      pageQuery.range(from, to),
      this.countAdminOrdersByStatus(options.search),
    ]);

    if (pageResult.error) {
      if (pageResult.error.code === 'PGRST103') {
        const count = await this.countFilteredAdminOrders(
          options.search,
          options.statuses,
        );

        return { data: [], count, statusCounts };
      }

      throw new InternalServerErrorException('Unable to retrieve orders');
    }

    return {
      data: (pageResult.data ?? []) as unknown as AdminOrderRecord[],
      count: pageResult.count ?? 0,
      statusCounts,
    };
  }

  private createFilteredAdminOrdersQuery(
    selection: string,
    selectOptions: { count: 'exact'; head?: boolean },
    search?: string,
    statuses?: InstancesStatus[],
  ) {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .select(selection, selectOptions)
      .in('client.status', [
        UserStatus.Active,
        UserStatus.DeletionPending,
        UserStatus.DeletionProcessing,
        UserStatus.Deleted,
      ])
      .eq('client.role.name', Role.Client);

    if (search) {
      const term = `%${search}%`;
      query = query.or(
        `first_name.ilike.${term},last_name.ilike.${term},email.ilike.${term}`,
        { referencedTable: 'client' },
      );
    }

    if (statuses?.length) {
      query = query.in('status', statuses);
    }

    return query;
  }

  private async countFilteredAdminOrders(
    search?: string,
    statuses?: InstancesStatus[],
  ): Promise<number> {
    const { count, error } = await this.createFilteredAdminOrdersQuery(
      ADMIN_ORDER_COUNT_SELECTION,
      { count: 'exact', head: true },
      search,
      statuses,
    );

    if (error) {
      throw new InternalServerErrorException('Unable to count orders');
    }

    return count ?? 0;
  }

  private async countAdminOrdersByStatus(
    search?: string,
  ): Promise<Record<InstancesStatus, number>> {
    const statuses = Object.values(InstancesStatus);
    const counts = await Promise.all(
      statuses.map((status) => this.countFilteredAdminOrders(search, [status])),
    );

    return statuses.reduce<Record<InstancesStatus, number>>(
      (result, status, index) => {
        result[status] = counts[index];
        return result;
      },
      {
        [InstancesStatus.PENDING]: 0,
        [InstancesStatus.IN_PROGRESS]: 0,
        [InstancesStatus.ACTIVE]: 0,
        [InstancesStatus.CANCELLED]: 0,
      },
    );
  }

  async findClientOrders(
    clientId: string,
    options: FindOrdersOptions,
  ): Promise<ClientOrdersResult> {
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 20;
    const sortBy = options.sortBy ?? OrdersSortBy.CreatedAt;
    const ascending =
      (options.sortOrder ?? OrdersSortOrder.Descending) ===
      OrdersSortOrder.Ascending;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let pageQuery = this.createFilteredClientOrdersQuery(
      CLIENT_ORDER_SELECTION,
      { count: 'exact' },
      clientId,
      options.search,
      options.statuses,
    );

    pageQuery =
      sortBy === OrdersSortBy.Id
        ? pageQuery.order('id', { ascending })
        : pageQuery
            .order('created_at', { ascending })
            .order('id', { ascending });

    const [pageResult, statusCounts] = await Promise.all([
      pageQuery.range(from, to),
      this.countClientOrdersByStatus(clientId, options.search),
    ]);

    if (pageResult.error) {
      if (pageResult.error.code === 'PGRST103') {
        const count = await this.countFilteredClientOrders(
          clientId,
          options.search,
          options.statuses,
        );

        return { data: [], count, statusCounts };
      }

      throw new InternalServerErrorException(
        'Unable to retrieve client orders',
      );
    }

    return {
      data: (pageResult.data ?? []) as unknown as ClientOrderRecord[],
      count: pageResult.count ?? 0,
      statusCounts,
    };
  }

  private createFilteredClientOrdersQuery(
    selection: string,
    selectOptions: { count: 'exact'; head?: boolean },
    clientId: string,
    search?: string,
    statuses?: InstancesStatus[],
  ) {
    let query = this.supabase
      .from('medusa_collection_client_product_instance')
      .select(selection, selectOptions)
      .eq('client_id', clientId);

    if (search) {
      query = query.ilike('product.name', `%${search}%`);
    }

    if (statuses?.length) {
      query = query.in('status', statuses);
    }

    return query;
  }

  private async countFilteredClientOrders(
    clientId: string,
    search?: string,
    statuses?: InstancesStatus[],
  ): Promise<number> {
    const { count, error } = await this.createFilteredClientOrdersQuery(
      CLIENT_ORDER_COUNT_SELECTION,
      { count: 'exact', head: true },
      clientId,
      search,
      statuses,
    );

    if (error) {
      throw new InternalServerErrorException('Unable to count client orders');
    }

    return count ?? 0;
  }

  private async countClientOrdersByStatus(
    clientId: string,
    search?: string,
  ): Promise<Record<InstancesStatus, number>> {
    const statuses = Object.values(InstancesStatus);
    const counts = await Promise.all(
      statuses.map((status) =>
        this.countFilteredClientOrders(clientId, search, [status]),
      ),
    );

    return statuses.reduce<Record<InstancesStatus, number>>(
      (result, status, index) => {
        result[status] = counts[index];
        return result;
      },
      {
        [InstancesStatus.PENDING]: 0,
        [InstancesStatus.IN_PROGRESS]: 0,
        [InstancesStatus.ACTIVE]: 0,
        [InstancesStatus.CANCELLED]: 0,
      },
    );
  }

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
      .select('status, archived_at')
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

    return {
      status: data.status as InstancesStatus,
      archived_at: data.archived_at as string | null,
    };
  }

  async archiveOwnedActiveInstance(
    id: string,
    clientId: string,
    archivedAt: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .update({ archived_at: archivedAt })
      .eq('id', id)
      .eq('client_id', clientId)
      .eq('status', InstancesStatus.ACTIVE)
      .is('archived_at', null)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to archive instance');
    }

    return data !== null;
  }

  async updateCustomName(
    id: string,
    clientId: string,
    customName: string | null,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .update({
        custom_name: customName,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('client_id', clientId)
      .eq('status', InstancesStatus.ACTIVE)
      .is('archived_at', null)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to update custom name');
    }

    return data !== null;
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
