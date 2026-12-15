import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

function normalizeCustomName(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateInstanceCustomNameDto {
  @Transform(({ value }) => normalizeCustomName(value as unknown))
  @ValidateIf((_object, value: unknown) => value !== null)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  customName!: string | null;
}
