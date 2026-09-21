import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Role } from '../common/auth/role.enum';
import { AuthService } from './auth.service';
import type { AuthPrincipal } from './auth.types';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { Roles } from './decorators/roles.decorator';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { SignInDto } from './dto/signin.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { PasswordResetService } from './password-reset/password-reset.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() request: RegisterDto) {
    await this.authService.register(request);

    return { message: 'Account created' };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  signIn(@Body() request: SignInDto) {
    return this.authService.signIn(
      request.email,
      request.password,
      request.expected_role,
    );
  }

  @Public()
  @Post('forgot-password')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 15 * 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  async forgotPassword(@Body() request: ForgotPasswordDto) {
    await this.passwordResetService.requestPasswordReset(request.email);

    return {
      message: 'If an active account exists, a reset email has been sent',
    };
  }

  @Public()
  @Post('reset-password')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 15 * 60_000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Body() request: ResetPasswordDto): Promise<void> {
    return this.passwordResetService.resetPassword(
      request.token,
      request.new_password,
    );
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() request: RefreshTokenDto) {
    return this.authService.refresh(request.refresh_token);
  }

  @Roles(Role.Admin, Role.Client)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body() request: RefreshTokenDto, @CurrentUser() user: AuthPrincipal) {
    return this.authService.logout(request.refresh_token, user.userId);
  }

  @Roles(Role.Admin, Role.Client)
  @Patch('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  changePassword(
    @Body() request: ChangePasswordDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<void> {
    return this.authService.changePassword(
      user.userId,
      request.current_password,
      request.new_password,
    );
  }
}
