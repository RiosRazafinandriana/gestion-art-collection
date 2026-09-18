import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { UserStatus } from '../../../common/auth/user-status.enum';

export enum ClientsSortBy {
  Name = 'name',
  CreatedAt = 'created_at',
}

export enum ClientsSortOrder {
  Ascending = 'asc',
  Descending = 'desc',
}

function parseStatuses(value: unknown): unknown {
  return typeof value === 'string'
    ? value
        .split(',')
        .map((status) => status.trim())
        .filter(Boolean)
    : value;
}

function normalizeSearch(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() || undefined : value;
}

export class QueryClientsByStatusDto {
  @Transform(({ value }) => parseStatuses(value))
  @IsArray()
  @IsEnum(UserStatus, { each: true })
  @ArrayMinSize(1, { message: 'Au moins un statut doit être fourni' })
  statuses!: UserStatus[];

  @IsOptional()
  @Transform(({ value }) => normalizeSearch(value))
  @IsString()
  @MaxLength(160)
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

  @IsOptional()
  @IsEnum(ClientsSortBy)
  sort_by: ClientsSortBy = ClientsSortBy.CreatedAt;

  @IsOptional()
  @IsEnum(ClientsSortOrder)
  sort_order: ClientsSortOrder = ClientsSortOrder.Descending;
}
