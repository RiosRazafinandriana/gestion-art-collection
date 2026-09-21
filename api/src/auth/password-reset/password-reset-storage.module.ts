import { Module } from '@nestjs/common';
import { SupabaseModule } from '../../config/supabase.module';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';

@Module({
  imports: [SupabaseModule],
  providers: [PasswordResetTokensRepository],
  exports: [PasswordResetTokensRepository],
})
export class PasswordResetStorageModule {}
