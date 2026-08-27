import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { UserStatus } from "src/common/auth/user-status.enum";

export class QueryClientsByStatusDto {
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
    @IsArray()
    @IsEnum(UserStatus, { each: true })
    @ArrayMinSize(1, { message: 'Au moins un statut doit être fourni' })
    statuses!: UserStatus[];

    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    page_size: number = 20;
}