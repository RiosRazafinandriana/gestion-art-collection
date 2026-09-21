import { Module } from '@nestjs/common';
import { PasswordResetStorageModule } from '../auth/password-reset/password-reset-storage.module';
import { SupabaseModule } from '../config/supabase.module';
import { UsersRepository } from './users.repository';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { CurrentUserController } from './current-user.controller';

@Module({
  imports: [SupabaseModule, PasswordResetStorageModule],
  controllers: [UsersController, CurrentUserController],
  providers: [UsersRepository, UsersService],
  exports: [UsersRepository],
})
export class UsersModule {}
