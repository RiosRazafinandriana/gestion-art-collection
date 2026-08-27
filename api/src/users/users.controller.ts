import { Controller, Get, Query } from "@nestjs/common";
import { UsersService } from "./users.service";
import { PaginatedUsersRetrievedByStatusDto } from "./dto/users-retrieved-by-status.dto";
import { QueryClientsByStatusDto } from "./dto/query-clients-by-status.dto";
import { Roles } from "src/auth/decorators/roles.decorator";
import { Role } from "src/common/auth/role.enum";
import { Public } from "src/auth/decorators/public.decorator";


@Controller('users')
export class UsersController {
    constructor(
        private readonly usersService: UsersService
    ){}

    //@Roles(Role.Admin)
    @Public()
    @Get('clients')
    async findClientsByStatus(
        @Query() query: QueryClientsByStatusDto,
    ): Promise<PaginatedUsersRetrievedByStatusDto> {
        return await this.usersService.findClientsByStatus(query);
    }
}