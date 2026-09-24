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

  describe('current user profile', () => {
    const profileRow = {
      id: USER_ID,
      first_name: 'Marie',
      last_name: 'Dupont',
      email: 'marie@example.com',
      role: { name: Role.Client },
    };

    it('retrieves a public profile without selecting the password', async () => {
      const profileBuilder = createQueryBuilder({
        data: profileRow,
        error: null,
      });
      const { repository } = createRepository(profileBuilder);

      await expect(repository.findProfileById(USER_ID)).resolves.toEqual({
        id: USER_ID,
        firstName: 'Marie',
        lastName: 'Dupont',
        email: 'marie@example.com',
        role: Role.Client,
      });
      expect(profileBuilder.select).toHaveBeenCalledWith(
        expect.not.stringContaining('password'),
      );
      expect(profileBuilder.eq).toHaveBeenCalledWith('id', USER_ID);
    });

    it('updates only supported profile columns and the timestamp', async () => {
      const updateBuilder = createQueryBuilder({
        data: {
          ...profileRow,
          first_name: 'Jeanne',
          email: 'jeanne@example.com',
        },
        error: null,
      });
      const { repository } = createRepository(updateBuilder);

      await expect(
        repository.updateProfile(USER_ID, {
          firstName: 'Jeanne',
          email: 'jeanne@example.com',
        }),
      ).resolves.toMatchObject({
        firstName: 'Jeanne',
        email: 'jeanne@example.com',
      });
      expect(updateBuilder.update).toHaveBeenCalledWith({
        first_name: 'Jeanne',
        email: 'jeanne@example.com',
        updated_at: NOW,
      });
      expect(updateBuilder.eq).toHaveBeenCalledWith('id', USER_ID);
    });

    it('returns 409 when the updated email is already in use', async () => {
      const updateBuilder = createQueryBuilder({
        data: null,
        error: { code: '23505', message: 'duplicate email' },
      });
      const { repository } = createRepository(updateBuilder);

      await expect(
        repository.updateProfile(USER_ID, { email: 'existing@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('returns 404 when the profile disappears during the update', async () => {
      const updateBuilder = createQueryBuilder({ data: null, error: null });
      const { repository } = createRepository(updateBuilder);

      await expect(
        repository.updateProfile(USER_ID, { firstName: 'Jeanne' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('updates the password hash and timestamp without returning it', async () => {
      const updateBuilder = createQueryBuilder({
        data: { id: USER_ID },
        error: null,
      });
      const { repository } = createRepository(updateBuilder);

      await repository.updatePassword(USER_ID, 'new-password-hash', 3);

      expect(updateBuilder.update).toHaveBeenCalledWith({
        password: 'new-password-hash',
        auth_version: 4,
        updated_at: NOW,
      });
      expect(updateBuilder.eq).toHaveBeenCalledWith('auth_version', 3);
      expect(updateBuilder.select).toHaveBeenCalledWith('id');
    });
  });

  describe('authentication state', () => {
    it('returns the account status and current auth version', async () => {
      const authStateBuilder = createQueryBuilder({
        data: { status: UserStatus.Active, auth_version: 6 },
        error: null,
      });
      const { repository } = createRepository(authStateBuilder);

      await expect(repository.findAuthStateById(USER_ID)).resolves.toEqual({
        status: UserStatus.Active,
        authVersion: 6,
      });
      expect(authStateBuilder.select).toHaveBeenCalledWith(
        'status, auth_version',
      );
    });

    it('maps the auth version when loading credentials', async () => {
      const authBuilder = createQueryBuilder({
        data: {
          id: USER_ID,
          password: 'password-hash',
          status: UserStatus.Active,
          auth_version: 6,
          role: { name: Role.Client },
        },
        error: null,
      });
      const { repository } = createRepository(authBuilder);

      await expect(repository.findById(USER_ID)).resolves.toEqual({
        id: USER_ID,
        passwordHash: 'password-hash',
        status: UserStatus.Active,
        role: Role.Client,
        authVersion: 6,
      });
    });
  });

  describe('client suspension', () => {
    it('atomically suspends an active client and increments auth version', async () => {
      const roleBuilder = createQueryBuilder({
        data: { id: CLIENT_ROLE_ID },
        error: null,
      });
      const updateBuilder = createQueryBuilder({
        data: { id: USER_ID },
        error: null,
      });
      const { repository } = createRepository(roleBuilder, updateBuilder);

      await expect(repository.suspendClient(USER_ID, 4)).resolves.toBe(true);

      expect(roleBuilder.eq).toHaveBeenCalledWith('name', Role.Client);
      expect(updateBuilder.update).toHaveBeenCalledWith({
        status: UserStatus.Suspended,
        auth_version: 5,
        updated_at: NOW,
      });
      expect(updateBuilder.eq.mock.calls).toEqual([
        ['id', USER_ID],
        ['id_role', CLIENT_ROLE_ID],
        ['status', UserStatus.Active],
        ['auth_version', 4],
      ]);
      expect(updateBuilder.select).toHaveBeenCalledWith('id');
    });

    it('returns false when the conditional transition does not match', async () => {
      const roleBuilder = createQueryBuilder({
        data: { id: CLIENT_ROLE_ID },
        error: null,
      });
      const updateBuilder = createQueryBuilder({ data: null, error: null });
      const { repository } = createRepository(roleBuilder, updateBuilder);

      await expect(repository.suspendClient(USER_ID, 4)).resolves.toBe(false);
    });

    it('returns 500 when the suspension update fails', async () => {
      const roleBuilder = createQueryBuilder({
        data: { id: CLIENT_ROLE_ID },
        error: null,
      });
      const updateBuilder = createQueryBuilder({
        data: null,
        error: { message: 'database unavailable' },
      });
      const { repository } = createRepository(roleBuilder, updateBuilder);

      await expect(repository.suspendClient(USER_ID, 4)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('password reset candidate', () => {
    it('retrieves only the fields required by password reset', async () => {
      const candidateBuilder = createQueryBuilder({
        data: {
          id: USER_ID,
          first_name: 'Marie',
          email: 'marie@example.com',
          status: UserStatus.Active,
          role: { name: Role.Client },
        },
        error: null,
      });
      const { repository } = createRepository(candidateBuilder);

      await expect(
        repository.findPasswordResetCandidateByEmail('marie@example.com'),
      ).resolves.toEqual({
        id: USER_ID,
        firstName: 'Marie',
        email: 'marie@example.com',
        status: UserStatus.Active,
        role: Role.Client,
      });
      expect(candidateBuilder.select).toHaveBeenCalledWith(
        expect.not.stringContaining('password'),
      );
      expect(candidateBuilder.eq).toHaveBeenCalledWith(
        'email',
        'marie@example.com',
      );
    });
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
