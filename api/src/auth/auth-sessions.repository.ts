import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT } from '../config/supabase.provider';

interface CreateAuthSessionInput {
  id: string;
  userId: string;
  currentTokenHash: string;
  expiresAt: Date;
}

interface RotateAuthSessionInput {
  id: string;
  userId: string;
  currentTokenHash: string;
  nextTokenHash: string;
}

@Injectable()
export class AuthSessionsRepository {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async createSession(input: CreateAuthSessionInput): Promise<void> {
    const { error } = await this.supabase
      .from('medusa_collection_auth_sessions')
      .insert({
        id: input.id,
        user_id: input.userId,
        current_token_hash: input.currentTokenHash,
        expires_at: input.expiresAt.toISOString(),
      });

    if (error) {
      throw new InternalServerErrorException(
        'Unable to create authentication session',
      );
    }
  }

  async rotateSession(input: RotateAuthSessionInput): Promise<boolean> {
    const now = new Date().toISOString();
    const { data, error } = await this.supabase
      .from('medusa_collection_auth_sessions')
      .update({
        current_token_hash: input.nextTokenHash,
      })
      .eq('id', input.id)
      .eq('user_id', input.userId)
      .eq('current_token_hash', input.currentTokenHash)
      .is('revoked_at', null)
      .gt('expires_at', now)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to rotate authentication session',
      );
    }

    return data !== null;
  }

  async revokeSession(id: string, userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('medusa_collection_auth_sessions')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId)
      .is('revoked_at', null);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to revoke authentication session',
      );
    }
  }

  async revokeAllSessionsForUser(userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('medusa_collection_auth_sessions')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('revoked_at', null);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to revoke authentication sessions',
      );
    }
  }

  async deleteAllSessionsForUser(userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('medusa_collection_auth_sessions')
      .delete()
      .eq('user_id', userId);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to delete authentication sessions',
      );
    }
  }
}
