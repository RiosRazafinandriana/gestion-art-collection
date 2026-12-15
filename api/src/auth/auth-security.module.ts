import { Module } from '@nestjs/common';
import { SupabaseModule } from '../config/supabase.module';
import { AuthSessionsRepository } from './auth-sessions.repository';
import { PasswordHashService } from './password-hash.service';

@Module({
  imports: [SupabaseModule],
  providers: [AuthSessionsRepository, PasswordHashService],
  exports: [AuthSessionsRepository, PasswordHashService],
})
export class AuthSecurityModule {}
