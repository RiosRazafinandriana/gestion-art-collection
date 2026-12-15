import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isRole, Role } from '../common/auth/role.enum';
import { isUserStatus, UserStatus } from '../common/auth/user-status.enum';
import { SUPABASE_CLIENT } from '../config/supabase.provider';
import {
  ClientsSortBy,
  ClientsSortOrder,
} from './dto/retrieval/query-clients-by-status.dto';
import { RegistrationDecisionStatus } from './registration-decision-status.enum';

const USER_AUTH_SELECTION =
  'id, password, status, auth_version, role:medusa_collection_roles(name)';
const USER_PROFILE_SELECTION =
  'id, first_name, last_name, email, role:medusa_collection_roles(name)';
const PASSWORD_RESET_CANDIDATE_SELECTION =
  'id, first_name, email, status, role:medusa_collection_roles(name)';

interface UserAuthRow {
  id: string;
  password: string;
  status: unknown;
  auth_version: number;
  role: { name: string } | null;
}

export interface UserAuthRecord {
  id: string;
  passwordHash: string;
  status: UserStatus | null;
  role: Role | null;
  authVersion: number;
}

export interface UserAuthState {
  status: UserStatus | null;
  authVersion: number;
}

interface UserProfileRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: { name: string } | null;
}

export interface UserProfileRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role | null;
}

interface PasswordResetCandidateRow {
  id: string;
  first_name: string;
  email: string;
  status: unknown;
  role: { name: string } | null;
}

export interface PasswordResetCandidate {
  id: string;
  firstName: string;
  email: string;
  status: UserStatus | null;
  role: Role | null;
}

interface CreateClientInput {
  lastName: string;
  firstName: string;
  email: string;
  passwordHash: string;
}

interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  email?: string;
}

interface ActiveClientRow {
  id: string;
}

interface ClientByStatusRow {
  id: string;
  last_name: string;
  first_name: string;
  email: string;
  status: UserStatus;
  created_at: string;
  validated_at: string | null;
}

interface ClientsByStatusResult {
  data: ClientByStatusRow[];
  count: number;
}

@Injectable()
export class UsersRepository {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async createClient(input: CreateClientInput): Promise<void> {
    const { data, error: roleError } = await this.supabase
      .from('medusa_collection_roles')
      .select('id')
      .eq('name', Role.Client)
      .maybeSingle();

    if (roleError || !data) {
      throw new InternalServerErrorException('Unable to create account');
    }

    const { error } = await this.supabase
      .from('medusa_collection_users')
      .insert({
        id_role: data.id,
        last_name: input.lastName,
        first_name: input.firstName,
        email: input.email,
        password: input.passwordHash,
      });

    if (error?.code === '23505') {
      throw new ConflictException('Account already exists');
    }

    if (error) {
      throw new InternalServerErrorException('Unable to create account');
    }
  }

  async findByEmail(email: string): Promise<UserAuthRecord | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select(USER_AUTH_SELECTION)
      .eq('email', email)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve user');
    }

    const user = data as unknown as UserAuthRow | null;
    return user ? this.toAuthRecord(user) : null;
  }

  async findPasswordResetCandidateByEmail(
    email: string,
  ): Promise<PasswordResetCandidate | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select(PASSWORD_RESET_CANDIDATE_SELECTION)
      .eq('email', email)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve password reset candidate',
      );
    }

    const user = data as unknown as PasswordResetCandidateRow | null;

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      firstName: user.first_name,
      email: user.email,
      status: isUserStatus(user.status) ? user.status : null,
      role: isRole(user.role?.name) ? user.role.name : null,
    };
  }

  async findProfileById(id: string): Promise<UserProfileRecord | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select(USER_PROFILE_SELECTION)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve user profile');
    }

    const user = data as unknown as UserProfileRow | null;
    return user ? this.toProfileRecord(user) : null;
  }

  async updateProfile(
    id: string,
    input: UpdateProfileInput,
  ): Promise<UserProfileRecord> {
    const updates: {
      first_name?: string;
      last_name?: string;
      email?: string;
      updated_at: string;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (input.firstName !== undefined) {
      updates.first_name = input.firstName;
    }

    if (input.lastName !== undefined) {
      updates.last_name = input.lastName;
    }

    if (input.email !== undefined) {
      updates.email = input.email;
    }

    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update(updates)
      .eq('id', id)
      .select(USER_PROFILE_SELECTION)
      .maybeSingle();

    if (error?.code === '23505') {
      throw new ConflictException('Email already in use');
    }

    if (error) {
      throw new InternalServerErrorException('Unable to update user profile');
    }

    if (!data) {
      throw new NotFoundException('User profile not found');
    }

    return this.toProfileRecord(data as unknown as UserProfileRow);
  }

  async findActiveClientIdByEmail(email: string): Promise<string | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select('id, medusa_collection_roles!inner(name)')
      .eq('email', email)
      .eq('status', UserStatus.Active)
      .eq('medusa_collection_roles.name', Role.Client)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve active client',
      );
    }

    const client = data as unknown as ActiveClientRow | null;
    return client?.id ?? null;
  }

  async findById(id: string): Promise<UserAuthRecord | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select(USER_AUTH_SELECTION)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve user');
    }

    const user = data as unknown as UserAuthRow | null;
    return user ? this.toAuthRecord(user) : null;
  }

  async findAuthStateById(id: string): Promise<UserAuthState | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select('status, auth_version')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve user status');
    }

    const authVersion: unknown = data?.auth_version;

    if (
      !data ||
      typeof authVersion !== 'number' ||
      !Number.isInteger(authVersion) ||
      authVersion < 1
    ) {
      return null;
    }

    return {
      status: isUserStatus(data.status) ? data.status : null,
      authVersion,
    };
  }

  async suspendClient(
    userId: string,
    expectedAuthVersion: number,
  ): Promise<boolean> {
    const { data: clientRole, error: roleError } = await this.supabase
      .from('medusa_collection_roles')
      .select('id')
      .eq('name', Role.Client)
      .maybeSingle();

    if (roleError || !clientRole) {
      throw new InternalServerErrorException('Unable to suspend client');
    }

    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        status: UserStatus.Suspended,
        auth_version: expectedAuthVersion + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .eq('id_role', clientRole.id)
      .eq('status', UserStatus.Active)
      .eq('auth_version', expectedAuthVersion)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to suspend client');
    }

    return data !== null;
  }

  async updatePassword(
    id: string,
    passwordHash: string,
    expectedAuthVersion: number,
  ): Promise<void> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        password: passwordHash,
        auth_version: expectedAuthVersion + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('auth_version', expectedAuthVersion)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to update password');
    }

    if (!data) {
      throw new NotFoundException('User not found');
    }
  }

  private toAuthRecord(user: UserAuthRow): UserAuthRecord {
    return {
      id: user.id,
      passwordHash: user.password,
      status: isUserStatus(user.status) ? user.status : null,
      role: isRole(user.role?.name) ? user.role.name : null,
      authVersion: user.auth_version,
    };
  }

  private toProfileRecord(user: UserProfileRow): UserProfileRecord {
    return {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      role: isRole(user.role?.name) ? user.role.name : null,
    };
  }

  private createFilteredClientsQuery(
    selection: string,
    selectOptions: { count: 'exact'; head?: boolean },
    statuses: UserStatus[],
    search?: string,
  ) {
    let query = this.supabase
      .from('medusa_collection_users')
      .select(selection, selectOptions)
      .in('status', statuses)
      .eq('medusa_collection_roles.name', Role.Client);

    if (search) {
      const term = `%${search}%`;
      query = query.or(
        `first_name.ilike.${term},last_name.ilike.${term},email.ilike.${term}`,
      );
    }

    return query;
  }

  async findClientsByStatus(
    statuses: UserStatus[],
    options?: {
      search?: string;
      page?: number;
      pageSize?: number;
      sortBy?: ClientsSortBy;
      sortOrder?: ClientsSortOrder;
    },
  ): Promise<ClientsByStatusResult> {
    const page = options?.page ?? 1;
    const pageSize = options?.pageSize ?? 20;
    const sortBy = options?.sortBy ?? ClientsSortBy.CreatedAt;
    const ascending =
      (options?.sortOrder ?? ClientsSortOrder.Descending) ===
      ClientsSortOrder.Ascending;

    // Calcul des bornes de pagination pour Postgres
    const from = (page - 1) * pageSize; // calcul de l'offset (indice de départ) pour sauter les lignes des pages antérieures
    const to = from + pageSize - 1; // calcul de l'index de destination

    let query = this.createFilteredClientsQuery(
      `
        id,
        last_name,
        first_name,
        email,
        status,
        created_at,
        validated_at,
        medusa_collection_roles!inner(
          name
        )
      `,
      { count: 'exact' },
      statuses,
      options?.search,
    );

    query =
      sortBy === ClientsSortBy.Name
        ? query
            .order('last_name', { ascending })
            .order('first_name', { ascending })
            .order('id', { ascending })
        : query.order('created_at', { ascending }).order('id', { ascending });

    // Application de la limite et de l'offset
    const { data, error, count } = await query.range(from, to);

    if (error) {
      if (error.code === 'PGRST103') {
        // Range hors limites : récupérer le count réel séparément
        const { count: realCount, error: countError } =
          await this.createFilteredClientsQuery(
            'id, medusa_collection_roles!inner(name)',
            { count: 'exact', head: true },
            statuses,
            options?.search,
          );

        if (countError) {
          throw new InternalServerErrorException(
            `Unable to retrieve users by statuses ${statuses.join(', ')}`,
          );
        }

        return { data: [], count: realCount ?? 0 };
      }

      throw new InternalServerErrorException(
        `Unable to retrieve users by statuses ${statuses.join(', ')}`,
      );
    }

    return {
      data: (data ?? []) as unknown as ClientByStatusRow[],
      count: count ?? 0,
    };
  }

  async processRegistrationDecision(
    userId: string,
    status: RegistrationDecisionStatus,
  ): Promise<void> {
    const { data: clientRole, error: roleError } = await this.supabase
      .from('medusa_collection_roles')
      .select('id')
      .eq('name', Role.Client)
      .maybeSingle();

    if (roleError || !clientRole) {
      throw new InternalServerErrorException(
        'Unable to process registration decision',
      );
    }

    const now = new Date().toISOString();
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        status,
        updated_at: now,
        validated_at: status === RegistrationDecisionStatus.Active ? now : null,
      })
      .eq('id', userId)
      .eq('id_role', clientRole.id)
      .eq('status', UserStatus.Pending)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to process registration decision',
      );
    }

    if (data) {
      return;
    }

    const { data: existingUser, error: lookupError } = await this.supabase
      .from('medusa_collection_users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (lookupError) {
      throw new InternalServerErrorException(
        'Unable to process registration decision',
      );
    }

    if (!existingUser) {
      throw new NotFoundException('Registration not found');
    }

    throw new ConflictException('Registration cannot be processed');
  }
}
