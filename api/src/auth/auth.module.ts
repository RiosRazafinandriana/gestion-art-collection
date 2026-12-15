import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { MailModule } from '../mail/mail.module';
import { SupabaseModule } from '../config/supabase.module';
import { UsersModule } from '../users/users.module';
import { AuthTokenService } from './auth-token.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AccessTokenGuard } from './guards/access-token.guard';
import { RolesGuard } from './guards/roles.guard';
import { PasswordResetStorageModule } from './password-reset/password-reset-storage.module';
import { PasswordResetTokenService } from './password-reset/password-reset-token.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { AuthSecurityModule } from './auth-security.module';

@Module({
  imports: [
    UsersModule,
    SupabaseModule,
    JwtModule.register({}),
    PasswordResetStorageModule,
    MailModule,
    AuthSecurityModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthTokenService,
    PasswordResetTokenService,
    PasswordResetService,
    {
      provide: APP_GUARD,
      useClass: AccessTokenGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AuthModule {}
