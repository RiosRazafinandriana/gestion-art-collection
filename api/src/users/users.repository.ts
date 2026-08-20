import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isRole, Role } from '../common/auth/role.enum';
import { isUserStatus, UserStatus } from '../common/auth/user-status.enum';
import { SUPABASE_CLIENT } from '../config/supabase.provider';

const USER_AUTH_SELECTION =
  'id, password, status, role:medusa_collection_roles(name)';

interface UserAuthRow {
  id: string;
  password: string;
  status: unknown;
  role: { name: string } | null;
}

interface UserAuthRecord {
  id: string;
  passwordHash: string;
  status: UserStatus | null;
  role: Role | null;
}

interface CreateClientInput {
  lastName: string;
  firstName: string;
  email: string;
  passwordHash: string;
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

  async findStatusById(id: string): Promise<UserStatus | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select('status')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to retrieve user status');
    }

    return isUserStatus(data?.status) ? data.status : null;
  }

  private toAuthRecord(user: UserAuthRow): UserAuthRecord {
    return {
      id: user.id,
      passwordHash: user.password,
      status: isUserStatus(user.status) ? user.status : null,
      role: isRole(user.role?.name) ? user.role.name : null,
    };
  }
}
