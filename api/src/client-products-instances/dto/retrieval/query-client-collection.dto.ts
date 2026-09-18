import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export enum ClientCollectionSortBy {
  CreatedAt = 'created_at',
}

export enum ClientCollectionSortOrder {
  Ascending = 'asc',
  Descending = 'desc',
}

function normalizeOptionalString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() || undefined : value;
}

export class QueryClientCollectionGroupsDto {
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalString(value))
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
  @IsEnum(ClientCollectionSortBy)
  sort_by: ClientCollectionSortBy = ClientCollectionSortBy.CreatedAt;

  @IsOptional()
  @IsEnum(ClientCollectionSortOrder)
  sort_order: ClientCollectionSortOrder = ClientCollectionSortOrder.Descending;
}

export class QueryClientCollectionDto extends QueryClientCollectionGroupsDto {
  @IsOptional()
  @Transform(({ value }) => normalizeOptionalString(value))
  @IsUUID()
  product_id?: string;
}
