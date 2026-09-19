import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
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

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
