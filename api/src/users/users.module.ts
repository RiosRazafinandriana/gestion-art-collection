import { Module } from '@nestjs/common';
import { SupabaseModule } from '../config/supabase.module';
import { UsersRepository } from './users.repository';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { CurrentUserController } from './current-user.controller';

@Module({
  imports: [SupabaseModule],
  controllers: [UsersController, CurrentUserController],
  providers: [UsersRepository, UsersService],
  exports: [UsersRepository],
})
export class UsersModule {}
