import { Controller, Get } from '@nestjs/common';
import { Roles } from './auth/decorators/roles.decorator';
import { Role } from './common/auth/role.enum';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Roles(Role.Admin, Role.Client)
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
