import { InternalServerErrorException } from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AuthSessionsRepository } from './auth-sessions.repository';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const NOW = '2026-09-19T10:15:30.000Z';

function createRepository(error: { message: string } | null = null) {
  const response = { data: null, error };
  const builder: Record<string, unknown> = {};

  for (const method of ['update', 'eq', 'is']) {
    builder[method] = jest.fn().mockReturnValue(builder);
  }

  builder.then = Promise.resolve(response).then.bind(Promise.resolve(response));
  const from = jest.fn().mockReturnValue(builder);

  return {
    builder: builder as {
      update: jest.Mock;
      eq: jest.Mock;
      is: jest.Mock;
    },
    from,
    repository: new AuthSessionsRepository({
      from,
    } as unknown as SupabaseClient),
  };
}

describe('AuthSessionsRepository revokeAllSessionsForUser', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('revokes every active session belonging to the user', async () => {
    const { builder, from, repository } = createRepository();

    await repository.revokeAllSessionsForUser(USER_ID);

    expect(from).toHaveBeenCalledWith('medusa_collection_auth_sessions');
    expect(builder.update).toHaveBeenCalledWith({ revoked_at: NOW });
    expect(builder.eq).toHaveBeenCalledWith('user_id', USER_ID);
    expect(builder.is).toHaveBeenCalledWith('revoked_at', null);
  });

  it('returns 500 when session revocation fails', async () => {
    const { repository } = createRepository({
      message: 'database unavailable',
    });

    await expect(
      repository.revokeAllSessionsForUser(USER_ID),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
