import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Role } from '../common/auth/role.enum';
import { isUserStatus, UserStatus } from '../common/auth/user-status.enum';
import { SUPABASE_CLIENT } from '../config/supabase.provider';
import { InstancesStatus } from '../client-products-instances/domain/instances.domain';

interface DeletionCandidateRow {
  id: string;
  status: unknown;
  auth_version: number;
  deletion_scheduled_at: string;
  updated_at: string | null;
}

export interface DeletionCandidate {
  id: string;
  status: UserStatus.DeletionPending | UserStatus.DeletionProcessing;
  authVersion: number;
  scheduledAt: string;
  updatedAt: string | null;
}

interface ClientInstanceRow {
  id: string;
}

interface InstanceImageRow {
  storage_path: string;
}

@Injectable()
export class AccountDeletionRepository {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async hasOtherActiveAdmin(userId: string): Promise<boolean> {
    const { count, error } = await this.supabase
      .from('medusa_collection_users')
      .select('id, medusa_collection_roles!inner(name)', {
        count: 'exact',
        head: true,
      })
      .eq('status', UserStatus.Active)
      .eq('medusa_collection_roles.name', Role.Admin)
      .neq('id', userId);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to verify active administrators',
      );
    }

    return (count ?? 0) > 0;
  }

  async requestDeletion(
    userId: string,
    expectedAuthVersion: number,
    requestedAt: string,
    scheduledAt: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        status: UserStatus.DeletionPending,
        deletion_requested_at: requestedAt,
        deletion_scheduled_at: scheduledAt,
        deleted_at: null,
        auth_version: expectedAuthVersion + 1,
        updated_at: requestedAt,
      })
      .eq('id', userId)
      .eq('status', UserStatus.Active)
      .eq('auth_version', expectedAuthVersion)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to schedule account deletion',
      );
    }

    return data !== null;
  }

  async cancelDeletion(
    userId: string,
    expectedAuthVersion: number,
    cancelledAt: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        status: UserStatus.Active,
        deletion_requested_at: null,
        deletion_scheduled_at: null,
        deleted_at: null,
        auth_version: expectedAuthVersion + 1,
        updated_at: cancelledAt,
      })
      .eq('id', userId)
      .eq('status', UserStatus.DeletionPending)
      .eq('auth_version', expectedAuthVersion)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to cancel account deletion',
      );
    }

    return data !== null;
  }

  async findDueCandidates(
    dueAt: string,
    limit: number,
  ): Promise<DeletionCandidate[]> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .select('id, status, auth_version, deletion_scheduled_at, updated_at')
      .in('status', [UserStatus.DeletionPending, UserStatus.DeletionProcessing])
      .lte('deletion_scheduled_at', dueAt)
      .order('deletion_scheduled_at', { ascending: true })
      .limit(limit);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve due account deletions',
      );
    }

    return ((data ?? []) as unknown as DeletionCandidateRow[]).map((row) => {
      if (
        !isUserStatus(row.status) ||
        (row.status !== UserStatus.DeletionPending &&
          row.status !== UserStatus.DeletionProcessing) ||
        !Number.isInteger(row.auth_version) ||
        row.auth_version < 1
      ) {
        throw new InternalServerErrorException(
          'Invalid account deletion candidate',
        );
      }

      return {
        id: row.id,
        status: row.status,
        authVersion: row.auth_version,
        scheduledAt: row.deletion_scheduled_at,
        updatedAt: row.updated_at,
      };
    });
  }

  async hasNonTerminalOrders(userId: string): Promise<boolean> {
    const { count, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', userId)
      .in('status', [InstancesStatus.PENDING, InstancesStatus.IN_PROGRESS]);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to verify non-terminal orders',
      );
    }

    return (count ?? 0) > 0;
  }

  async claimForPurge(
    userId: string,
    expectedStatus: UserStatus.DeletionPending | UserStatus.DeletionProcessing,
    expectedAuthVersion: number,
    claimedAt: string,
  ): Promise<number | null> {
    const claimedAuthVersion = expectedAuthVersion + 1;
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        status: UserStatus.DeletionProcessing,
        auth_version: claimedAuthVersion,
        updated_at: claimedAt,
      })
      .eq('id', userId)
      .eq('status', expectedStatus)
      .eq('auth_version', expectedAuthVersion)
      .select('auth_version')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to claim account deletion',
      );
    }

    return data === null ? null : claimedAuthVersion;
  }

  async findClientInstanceIds(userId: string): Promise<string[]> {
    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .select('id')
      .eq('client_id', userId);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve account instances',
      );
    }

    return ((data ?? []) as unknown as ClientInstanceRow[]).map(
      (instance) => instance.id,
    );
  }

  async findImageStoragePaths(instanceIds: string[]): Promise<string[]> {
    if (instanceIds.length === 0) {
      return [];
    }

    const { data, error } = await this.supabase
      .from('medusa_collection_client_product_instance_images')
      .select('storage_path')
      .in('instance_id', instanceIds);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve account image paths',
      );
    }

    return ((data ?? []) as unknown as InstanceImageRow[]).map(
      (image) => image.storage_path,
    );
  }

  async deleteImageRecords(instanceIds: string[]): Promise<void> {
    if (instanceIds.length === 0) {
      return;
    }

    const { error } = await this.supabase
      .from('medusa_collection_client_product_instance_images')
      .delete()
      .in('instance_id', instanceIds);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to delete account image records',
      );
    }
  }

  async clearInstanceCustomNames(instanceIds: string[]): Promise<void> {
    if (instanceIds.length === 0) {
      return;
    }

    const { error } = await this.supabase
      .from('medusa_collection_client_product_instance')
      .update({ custom_name: null })
      .in('id', instanceIds);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to clear account instance names',
      );
    }
  }

  async anonymizeUser(
    userId: string,
    expectedAuthVersion: number,
    anonymizedEmail: string,
    passwordHash: string,
    deletedAt: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .update({
        first_name: 'Compte',
        last_name: 'supprimé',
        email: anonymizedEmail,
        password: passwordHash,
        status: UserStatus.Deleted,
        validated_at: null,
        deleted_at: deletedAt,
        auth_version: expectedAuthVersion + 1,
        updated_at: deletedAt,
      })
      .eq('id', userId)
      .eq('status', UserStatus.DeletionProcessing)
      .eq('auth_version', expectedAuthVersion)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to anonymize account');
    }

    return data !== null;
  }

  async deleteUser(
    userId: string,
    expectedAuthVersion: number,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_users')
      .delete()
      .eq('id', userId)
      .eq('status', UserStatus.DeletionProcessing)
      .eq('auth_version', expectedAuthVersion)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException('Unable to delete account');
    }

    return data !== null;
  }
}
