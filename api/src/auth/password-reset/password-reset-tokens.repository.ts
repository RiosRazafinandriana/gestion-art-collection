import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLIENT } from '../../config/supabase.provider';

interface StorePasswordResetTokenInput {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

@Injectable()
export class PasswordResetTokensRepository {
  constructor(
    @Inject(SUPABASE_CLIENT)
    private readonly supabase: SupabaseClient,
  ) {}

  async store(input: StorePasswordResetTokenInput): Promise<void> {
    const { error } = await this.supabase
      .from('medusa_collection_password_reset_tokens')
      .upsert(
        {
          user_id: input.userId,
          token_hash: input.tokenHash,
          expires_at: input.expiresAt.toISOString(),
          created_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    if (error) {
      throw new InternalServerErrorException(
        'Unable to store password reset token',
      );
    }
  }

  async hasTokenCreatedAfter(
    userId: string,
    threshold: Date,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('medusa_collection_password_reset_tokens')
      .select('user_id')
      .eq('user_id', userId)
      .gte('created_at', threshold.toISOString())
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to retrieve password reset token',
      );
    }

    return data !== null;
  }

  async consumeValidToken(
    tokenHash: string,
    now: Date,
  ): Promise<{ userId: string } | null> {
    const { data, error } = await this.supabase
      .from('medusa_collection_password_reset_tokens')
      .delete()
      .eq('token_hash', tokenHash)
      .gt('expires_at', now.toISOString())
      .select('user_id')
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'Unable to consume password reset token',
      );
    }

    if (
      !data ||
      typeof data !== 'object' ||
      !('user_id' in data) ||
      typeof data.user_id !== 'string'
    ) {
      return null;
    }

    return { userId: data.user_id };
  }

  async deleteForUser(userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('medusa_collection_password_reset_tokens')
      .delete()
      .eq('user_id', userId);

    if (error) {
      throw new InternalServerErrorException(
        'Unable to delete password reset token',
      );
    }
  }

  async deleteExpired(now: Date): Promise<number> {
    const { error, count } = await this.supabase
      .from('medusa_collection_password_reset_tokens')
      .delete({ count: 'exact' })
      .lt('expires_at', now.toISOString());

    if (error) {
      throw new InternalServerErrorException(
        'Unable to delete expired password reset tokens',
      );
    }

    return count ?? 0;
  }
}
