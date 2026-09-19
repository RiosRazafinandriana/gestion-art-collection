import type { SupabaseClient } from '@supabase/supabase-js';
import { ClientsProductsInstancesRepository } from './client-products-instances.repository';
import { InstancesStatus } from './domain/instances.domain';

const INSTANCE_ID = '550e8400-e29b-41d4-a716-446655440000';
const CLIENT_ID = '64c9dc80-4dd5-48fe-b9c0-f60fc3197d19';
const PRODUCT_ID = '7296614c-63a3-41a3-a4de-a4bd7d32529d';
const NOW = '2026-09-19T10:15:30.000Z';

interface QueryResponse<T> {
  data: T;
  error: { code?: string; message: string } | null;
  count?: number | null;
}

function createQueryBuilder<T>(response: QueryResponse<T>) {
  const builder: Record<string, unknown> = {};

  for (const method of [
    'select',
    'update',
    'eq',
    'is',
    'in',
    'order',
    'or',
    'ilike',
  ]) {
    builder[method] = jest.fn().mockReturnValue(builder);
  }

  builder.maybeSingle = jest.fn().mockResolvedValue(response);
  builder.range = jest.fn().mockResolvedValue(response);
  builder.then = Promise.resolve(response).then.bind(Promise.resolve(response));

  return builder as {
    select: jest.Mock;
    update: jest.Mock;
    eq: jest.Mock;
    is: jest.Mock;
    in: jest.Mock;
    order: jest.Mock;
    or: jest.Mock;
    ilike: jest.Mock;
    maybeSingle: jest.Mock;
    range: jest.Mock;
    then: PromiseLike<QueryResponse<T>>['then'];
  };
}

function createRepository(
  ...builders: ReturnType<typeof createQueryBuilder>[]
) {
  const from = jest.fn();

  for (const builder of builders) {
    from.mockReturnValueOnce(builder);
  }

  return {
    repository: new ClientsProductsInstancesRepository({
      from,
    } as unknown as SupabaseClient),
    from,
  };
}

describe('ClientsProductsInstancesRepository', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('collection visibility', () => {
    it('excludes archived instances from the paginated collection', async () => {
      const builder = createQueryBuilder({
        data: [],
        error: null,
        count: 0,
      });
      const { repository } = createRepository(builder);

      await repository.findClientCollection(CLIENT_ID, {
        productId: PRODUCT_ID,
      });

      expect(builder.eq).toHaveBeenCalledWith('status', InstancesStatus.ACTIVE);
      expect(builder.is).toHaveBeenCalledWith('archived_at', null);
    });

    it('excludes archived instances from collection details', async () => {
      const builder = createQueryBuilder({ data: null, error: null });
      const { repository } = createRepository(builder);

      await repository.findClientCollectionInstanceById(INSTANCE_ID, CLIENT_ID);

      expect(builder.eq).toHaveBeenCalledWith('status', InstancesStatus.ACTIVE);
      expect(builder.is).toHaveBeenCalledWith('archived_at', null);
    });

    it('excludes archived instances from collection group counts and rows', async () => {
      const countBuilder = createQueryBuilder({
        data: null,
        error: null,
        count: 1,
      });
      const rowsBuilder = createQueryBuilder({
        data: [
          {
            id: INSTANCE_ID,
            created_at: NOW,
            product: {
              id: PRODUCT_ID,
              name: 'Product',
              image_url: null,
            },
          },
        ],
        error: null,
      });
      const { repository } = createRepository(countBuilder, rowsBuilder);

      await repository.findClientCollectionGroups(CLIENT_ID, {});

      for (const builder of [countBuilder, rowsBuilder]) {
        expect(builder.eq).toHaveBeenCalledWith(
          'status',
          InstancesStatus.ACTIVE,
        );
        expect(builder.is).toHaveBeenCalledWith('archived_at', null);
      }
    });
  });

  describe('archiveOwnedActiveInstance', () => {
    it('archives atomically without changing updated_at or status', async () => {
      const builder = createQueryBuilder({
        data: { id: INSTANCE_ID },
        error: null,
      });
      const { repository } = createRepository(builder);

      await expect(
        repository.archiveOwnedActiveInstance(INSTANCE_ID, CLIENT_ID, NOW),
      ).resolves.toBe(true);

      expect(builder.update).toHaveBeenCalledWith({ archived_at: NOW });
      expect(builder.eq.mock.calls).toEqual([
        ['id', INSTANCE_ID],
        ['client_id', CLIENT_ID],
        ['status', InstancesStatus.ACTIVE],
      ]);
      expect(builder.is).toHaveBeenCalledWith('archived_at', null);
    });

    it('returns false when the conditional update does not match', async () => {
      const builder = createQueryBuilder({ data: null, error: null });
      const { repository } = createRepository(builder);

      await expect(
        repository.archiveOwnedActiveInstance(INSTANCE_ID, CLIENT_ID, NOW),
      ).resolves.toBe(false);
    });
  });

  describe('updateCustomName', () => {
    it.each([
      ['a custom name', 'My Medusa'],
      ['null', null],
    ])('updates %s on an owned active instance', async (_label, customName) => {
      const builder = createQueryBuilder({
        data: { id: INSTANCE_ID },
        error: null,
      });
      const { repository } = createRepository(builder);

      await expect(
        repository.updateCustomName(INSTANCE_ID, CLIENT_ID, customName),
      ).resolves.toBe(true);

      expect(builder.update).toHaveBeenCalledWith({
        custom_name: customName,
        updated_at: NOW,
      });
      expect(builder.eq.mock.calls).toEqual([
        ['id', INSTANCE_ID],
        ['client_id', CLIENT_ID],
        ['status', InstancesStatus.ACTIVE],
      ]);
      expect(builder.is).toHaveBeenCalledWith('archived_at', null);
    });

    it('returns false when the conditional update does not match', async () => {
      const builder = createQueryBuilder({ data: null, error: null });
      const { repository } = createRepository(builder);

      await expect(
        repository.updateCustomName(INSTANCE_ID, CLIENT_ID, 'My Medusa'),
      ).resolves.toBe(false);
    });
  });
});
