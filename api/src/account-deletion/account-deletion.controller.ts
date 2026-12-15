import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { AuthPrincipal } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/auth/role.enum';
import {
  AccountDeletionService,
  type AccountDeletionSchedule,
} from './account-deletion.service';
import { CancelAccountDeletionDto } from './dto/cancel-account-deletion.dto';
import { RequestAccountDeletionDto } from './dto/request-account-deletion.dto';

@Controller()
export class AccountDeletionController {
  constructor(
    private readonly accountDeletionService: AccountDeletionService,
  ) {}

  @Roles(Role.Admin, Role.Client)
  @Post('users/me/deletion-request')
  @HttpCode(HttpStatus.ACCEPTED)
  requestDeletion(
    @Body() request: RequestAccountDeletionDto,
    @CurrentUser() user: AuthPrincipal,
  ): Promise<AccountDeletionSchedule> {
    return this.accountDeletionService.requestDeletion(
      user.userId,
      request.current_password,
    );
  }

  @Public()
  @Post('auth/cancel-account-deletion')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 15 * 60_000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  cancelDeletion(@Body() request: CancelAccountDeletionDto): Promise<void> {
    return this.accountDeletionService.cancelDeletion(
      request.email,
      request.password,
    );
  }
}
