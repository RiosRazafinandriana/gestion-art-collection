import type { SupabaseClient } from '@supabase/supabase-js';
import { UserStatus } from '../common/auth/user-status.enum';
import { AccountDeletionRepository } from './account-deletion.repository';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const NOW = '2026-09-23T08:00:00.000Z';
const SCHEDULED_AT = '2026-10-23T08:00:00.000Z';

interface QueryResponse<T> {
  data: T;
  error: { message: string } | null;
  count?: number | null;
}

function createQueryBuilder<T>(response: QueryResponse<T>) {
  const builder: Record<string, unknown> = {};

  for (const method of [
    'select',
    'update',
    'delete',
    'eq',
    'neq',
    'in',
    'lte',
    'order',
    'limit',
  ]) {
    builder[method] = jest.fn().mockReturnValue(builder);
  }

  builder.maybeSingle = jest.fn().mockResolvedValue(response);
  builder.then = Promise.resolve(response).then.bind(Promise.resolve(response));

  return builder as Record<string, jest.Mock> & PromiseLike<QueryResponse<T>>;
}

function createRepository(builder: ReturnType<typeof createQueryBuilder>) {
  const from = jest.fn().mockReturnValue(builder);

  return {
    repository: new AccountDeletionRepository({
      from,
    } as unknown as SupabaseClient),
    from,
    builder,
  };
}

describe('AccountDeletionRepository', () => {
  it('conditionally schedules an active account and rotates its auth version', async () => {
    const builder = createQueryBuilder({ data: { id: USER_ID }, error: null });
    const { repository } = createRepository(builder);

    await expect(
      repository.requestDeletion(USER_ID, 3, NOW, SCHEDULED_AT),
    ).resolves.toBe(true);
    expect(builder.update).toHaveBeenCalledWith({
      status: UserStatus.DeletionPending,
      deletion_requested_at: NOW,
      deletion_scheduled_at: SCHEDULED_AT,
      deleted_at: null,
      auth_version: 4,
      updated_at: NOW,
    });
    expect(builder.eq).toHaveBeenCalledWith('status', UserStatus.Active);
    expect(builder.eq).toHaveBeenCalledWith('auth_version', 3);
  });

  it('only restores a deletion that has not started processing', async () => {
    const builder = createQueryBuilder({ data: { id: USER_ID }, error: null });
    const { repository } = createRepository(builder);

    await expect(repository.cancelDeletion(USER_ID, 4, NOW)).resolves.toBe(
      true,
    );
    expect(builder.update).toHaveBeenCalledWith({
      status: UserStatus.Active,
      deletion_requested_at: null,
      deletion_scheduled_at: null,
      deleted_at: null,
      auth_version: 5,
      updated_at: NOW,
    });
    expect(builder.eq).toHaveBeenCalledWith(
      'status',
      UserStatus.DeletionPending,
    );
  });

  it('atomically claims pending or interrupted work for one purge worker', async () => {
    const builder = createQueryBuilder({
      data: { auth_version: 5 },
      error: null,
    });
    const { repository } = createRepository(builder);

    await expect(
      repository.claimForPurge(USER_ID, UserStatus.DeletionProcessing, 4, NOW),
    ).resolves.toBe(5);
    expect(builder.update).toHaveBeenCalledWith({
      status: UserStatus.DeletionProcessing,
      auth_version: 5,
      updated_at: NOW,
    });
    expect(builder.eq).toHaveBeenCalledWith(
      'status',
      UserStatus.DeletionProcessing,
    );
    expect(builder.eq).toHaveBeenCalledWith('auth_version', 4);
  });

  it('anonymizes personal fields without severing order ownership', async () => {
    const builder = createQueryBuilder({ data: { id: USER_ID }, error: null });
    const { repository } = createRepository(builder);

    await expect(
      repository.anonymizeUser(
        USER_ID,
        5,
        'deleted+random@invalid.local',
        'password-hash',
        NOW,
      ),
    ).resolves.toBe(true);
    expect(builder.update).toHaveBeenCalledWith({
      first_name: 'Compte',
      last_name: 'supprimé',
      email: 'deleted+random@invalid.local',
      password: 'password-hash',
      status: UserStatus.Deleted,
      validated_at: null,
      deleted_at: NOW,
      auth_version: 6,
      updated_at: NOW,
    });
    expect(builder.eq).toHaveBeenCalledWith(
      'status',
      UserStatus.DeletionProcessing,
    );
  });
});
