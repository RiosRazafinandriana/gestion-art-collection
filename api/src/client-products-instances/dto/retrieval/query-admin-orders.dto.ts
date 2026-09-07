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
import { InstancesStatus } from '../../domain/instances.domain';

export enum AdminOrdersSortBy {
  Id = 'id',
  CreatedAt = 'created_at',
}

export enum AdminOrdersSortOrder {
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

export class QueryAdminOrdersDto {
  @IsOptional()
  @Transform(({ value }) => parseStatuses(value))
  @IsArray()
  @IsEnum(InstancesStatus, { each: true })
  @ArrayMinSize(1)
  statuses?: InstancesStatus[];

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
  @IsEnum(AdminOrdersSortBy)
  sort_by: AdminOrdersSortBy = AdminOrdersSortBy.CreatedAt;

  @IsOptional()
  @IsEnum(AdminOrdersSortOrder)
  sort_order: AdminOrdersSortOrder = AdminOrdersSortOrder.Descending;
}
