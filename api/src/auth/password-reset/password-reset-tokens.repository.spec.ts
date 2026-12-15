import { InternalServerErrorException } from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const NOW = '2026-09-21T10:00:00.000Z';
const TOKEN_HASH = 'a'.repeat(64);

interface QueryResponse<T> {
  data: T;
  error: { message: string } | null;
  count?: number | null;
}

function createQueryBuilder<T>(response: QueryResponse<T>) {
  const builder: Record<string, unknown> = {};

  for (const method of [
    'upsert',
    'select',
    'eq',
    'gte',
    'gt',
    'lt',
    'delete',
  ]) {
    builder[method] = jest.fn().mockReturnValue(builder);
  }

  builder.maybeSingle = jest.fn().mockResolvedValue(response);
  builder.then = Promise.resolve(response).then.bind(Promise.resolve(response));

  return builder as {
    upsert: jest.Mock;
    select: jest.Mock;
    eq: jest.Mock;
    gte: jest.Mock;
    gt: jest.Mock;
    lt: jest.Mock;
    delete: jest.Mock;
    maybeSingle: jest.Mock;
    then: PromiseLike<QueryResponse<T>>['then'];
  };
}

function createRepository<T>(response: QueryResponse<T>) {
  const builder = createQueryBuilder(response);
  const from = jest.fn().mockReturnValue(builder);

  return {
    builder,
    from,
    repository: new PasswordResetTokensRepository({
      from,
    } as unknown as SupabaseClient),
  };
}

describe('PasswordResetTokensRepository', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('stores one current token per user', async () => {
    const { builder, from, repository } = createRepository({
      data: null,
      error: null,
    });
    const expiresAt = new Date('2026-09-21T10:30:00.000Z');

    await repository.store({
      userId: USER_ID,
      tokenHash: TOKEN_HASH,
      expiresAt,
    });

    expect(from).toHaveBeenCalledWith(
      'medusa_collection_password_reset_tokens',
    );
    expect(builder.upsert).toHaveBeenCalledWith(
      {
        user_id: USER_ID,
        token_hash: TOKEN_HASH,
        expires_at: expiresAt.toISOString(),
        created_at: NOW,
      },
      { onConflict: 'user_id' },
    );
  });

  it('detects a recently-created token', async () => {
    const { builder, repository } = createRepository({
      data: { user_id: USER_ID },
      error: null,
    });
    const threshold = new Date('2026-09-21T09:58:00.000Z');

    await expect(
      repository.hasTokenCreatedAfter(USER_ID, threshold),
    ).resolves.toBe(true);
    expect(builder.gte).toHaveBeenCalledWith(
      'created_at',
      threshold.toISOString(),
    );
  });

  it('atomically consumes a non-expired token', async () => {
    const { builder, repository } = createRepository({
      data: { user_id: USER_ID },
      error: null,
    });
    const now = new Date(NOW);

    await expect(
      repository.consumeValidToken(TOKEN_HASH, now),
    ).resolves.toEqual({ userId: USER_ID });
    expect(builder.delete).toHaveBeenCalledWith();
    expect(builder.eq).toHaveBeenCalledWith('token_hash', TOKEN_HASH);
    expect(builder.gt).toHaveBeenCalledWith('expires_at', NOW);
  });

  it('returns null when a token cannot be consumed', async () => {
    const { repository } = createRepository({ data: null, error: null });

    await expect(
      repository.consumeValidToken(TOKEN_HASH, new Date(NOW)),
    ).resolves.toBeNull();
  });

  it('deletes every expired token and returns the count', async () => {
    const { builder, repository } = createRepository({
      data: null,
      error: null,
      count: 3,
    });

    await expect(repository.deleteExpired(new Date(NOW))).resolves.toBe(3);
    expect(builder.delete).toHaveBeenCalledWith({ count: 'exact' });
    expect(builder.lt).toHaveBeenCalledWith('expires_at', NOW);
  });

  it('maps Supabase failures to an internal server error', async () => {
    const { repository } = createRepository({
      data: null,
      error: { message: 'database unavailable' },
    });

    await expect(repository.deleteForUser(USER_ID)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
