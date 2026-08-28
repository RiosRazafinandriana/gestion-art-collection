import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Role } from '../common/auth/role.enum';
import { UserStatus } from '../common/auth/user-status.enum';
import { RegistrationDecisionStatus } from './registration-decision-status.enum';
import { UsersRepository } from './users.repository';

const USER_ID = '550e8400-e29b-41d4-a716-446655440000';
const CLIENT_ROLE_ID = '64c9dc80-4dd5-48fe-b9c0-f60fc3197d19';
const NOW = '2026-08-28T10:15:30.000Z';

interface QueryResponse<T> {
  data: T;
  error: { code?: string; message: string } | null;
  count?: number | null;
}

function createQueryBuilder<T>(response: QueryResponse<T>) {
  const builder: Record<string, unknown> = {};

  for (const method of ['select', 'update', 'eq', 'in', 'order', 'or']) {
    builder[method] = jest.fn().mockReturnValue(builder);
  }

  builder.maybeSingle = jest.fn().mockResolvedValue(response);
  builder.range = jest.fn().mockResolvedValue(response);
  builder.then = Promise.resolve(response).then.bind(Promise.resolve(response));

  return builder as {
    select: jest.Mock;
    update: jest.Mock;
    eq: jest.Mock;
    in: jest.Mock;
    order: jest.Mock;
    or: jest.Mock;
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
    repository: new UsersRepository({ from } as unknown as SupabaseClient),
    from,
  };
}

describe('UsersRepository', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('processRegistrationDecision', () => {
    it.each([
      {
        decision: RegistrationDecisionStatus.Active,
        validatedAt: NOW,
      },
      {
        decision: RegistrationDecisionStatus.Rejected,
        validatedAt: null,
      },
    ])(
      'atomically moves a pending client to $decision',
      async ({ decision, validatedAt }) => {
        const roleBuilder = createQueryBuilder({
          data: { id: CLIENT_ROLE_ID },
          error: null,
        });
        const updateBuilder = createQueryBuilder({
          data: { id: USER_ID },
          error: null,
        });
        const { repository } = createRepository(roleBuilder, updateBuilder);

        await repository.processRegistrationDecision(USER_ID, decision);

        expect(roleBuilder.eq).toHaveBeenCalledWith('name', Role.Client);
        expect(updateBuilder.update).toHaveBeenCalledWith({
          status: decision,
          updated_at: NOW,
          validated_at: validatedAt,
        });
        expect(updateBuilder.eq.mock.calls).toEqual([
          ['id', USER_ID],
          ['id_role', CLIENT_ROLE_ID],
          ['status', UserStatus.Pending],
        ]);
      },
    );

    it('returns 404 when no user exists after the conditional update', async () => {
      const roleBuilder = createQueryBuilder({
        data: { id: CLIENT_ROLE_ID },
        error: null,
      });
      const updateBuilder = createQueryBuilder({ data: null, error: null });
      const lookupBuilder = createQueryBuilder({ data: null, error: null });
      const { repository } = createRepository(
        roleBuilder,
        updateBuilder,
        lookupBuilder,
      );

      await expect(
        repository.processRegistrationDecision(
          USER_ID,
          RegistrationDecisionStatus.Active,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns 409 when the user exists but is not a pending client', async () => {
      const roleBuilder = createQueryBuilder({
        data: { id: CLIENT_ROLE_ID },
        error: null,
      });
      const updateBuilder = createQueryBuilder({ data: null, error: null });
      const lookupBuilder = createQueryBuilder({
        data: { id: USER_ID },
        error: null,
      });
      const { repository } = createRepository(
        roleBuilder,
        updateBuilder,
        lookupBuilder,
      );

      await expect(
        repository.processRegistrationDecision(
          USER_ID,
          RegistrationDecisionStatus.Rejected,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('returns 500 when the conditional update fails', async () => {
      const roleBuilder = createQueryBuilder({
        data: { id: CLIENT_ROLE_ID },
        error: null,
      });
      const updateBuilder = createQueryBuilder({
        data: null,
        error: { message: 'database unavailable' },
      });
      const { repository, from } = createRepository(roleBuilder, updateBuilder);

      await expect(
        repository.processRegistrationDecision(
          USER_ID,
          RegistrationDecisionStatus.Active,
        ),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
      expect(from).toHaveBeenCalledTimes(2);
    });
  });

  describe('findClientsByStatus', () => {
    const statuses = [UserStatus.Pending, UserStatus.Rejected];
    const search = 'Dupont';
    const searchFilter =
      'first_name.ilike.%Dupont%,last_name.ilike.%Dupont%,email.ilike.%Dupont%';

    it('reuses every filter when recounting an out-of-range page', async () => {
      const pageBuilder = createQueryBuilder({
        data: null,
        error: { code: 'PGRST103', message: 'range not satisfiable' },
        count: null,
      });
      const countBuilder = createQueryBuilder({
        data: null,
        error: null,
        count: 21,
      });
      const { repository } = createRepository(pageBuilder, countBuilder);

      await expect(
        repository.findClientsByStatus(statuses, {
          search,
          page: 3,
          pageSize: 10,
        }),
      ).resolves.toEqual({ data: [], count: 21 });

      for (const builder of [pageBuilder, countBuilder]) {
        expect(builder.in).toHaveBeenCalledWith('status', statuses);
        expect(builder.eq).toHaveBeenCalledWith(
          'medusa_collection_roles.name',
          Role.Client,
        );
        expect(builder.or).toHaveBeenCalledWith(searchFilter);
      }
    });

    it('returns 500 when the fallback count query fails', async () => {
      const pageBuilder = createQueryBuilder({
        data: null,
        error: { code: 'PGRST103', message: 'range not satisfiable' },
      });
      const countBuilder = createQueryBuilder({
        data: null,
        error: { message: 'count failed' },
        count: null,
      });
      const { repository } = createRepository(pageBuilder, countBuilder);

      await expect(
        repository.findClientsByStatus(statuses),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });
});
