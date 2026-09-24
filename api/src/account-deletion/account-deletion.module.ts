import { Module } from '@nestjs/common';
import { AuthSecurityModule } from '../auth/auth-security.module';
import { PasswordResetStorageModule } from '../auth/password-reset/password-reset-storage.module';
import { ClientProductsInstancesModule } from '../client-products-instances/client-products-instances.module';
import { SupabaseModule } from '../config/supabase.module';
import { UsersModule } from '../users/users.module';
import { AccountDeletionController } from './account-deletion.controller';
import { AccountDeletionPurgeService } from './account-deletion-purge.service';
import { AccountDeletionRepository } from './account-deletion.repository';
import { AccountDeletionService } from './account-deletion.service';

@Module({
  imports: [
    SupabaseModule,
    UsersModule,
    AuthSecurityModule,
    PasswordResetStorageModule,
    ClientProductsInstancesModule,
  ],
  controllers: [AccountDeletionController],
  providers: [
    AccountDeletionRepository,
    AccountDeletionService,
    AccountDeletionPurgeService,
  ],
  exports: [AccountDeletionService],
})
export class AccountDeletionModule {}
