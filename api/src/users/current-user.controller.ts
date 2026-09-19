import { Body, Controller, Get, Patch } from '@nestjs/common';
import type { AuthPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/auth/role.enum';
import { CurrentUserProfileDto } from './dto/retrieval/current-user-profile.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { UsersService } from './users.service';

@Roles(Role.Admin, Role.Client)
@Controller('users/me')
export class CurrentUserController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  getCurrentProfile(
    @CurrentUser() user: AuthPrincipal,
  ): Promise<CurrentUserProfileDto> {
    return this.usersService.getCurrentProfile(user.userId);
  }

  @Patch()
  updateCurrentProfile(
    @CurrentUser() user: AuthPrincipal,
    @Body() dto: UpdateCurrentUserDto,
  ): Promise<CurrentUserProfileDto> {
    return this.usersService.updateCurrentProfile(user.userId, dto);
  }
}
