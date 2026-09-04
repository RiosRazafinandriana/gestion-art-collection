import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDefined,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class InstanceLigneDto {
  @IsString()
  @IsNotEmpty()
  nom!: string;

  @IsInt()
  prixAriary!: number;

  @IsString()
  @IsNotEmpty()
  famille!: string;
}

export class InstanceLignesDto {
  @IsUUID()
  id!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => InstanceLigneDto)
  lignes!: InstanceLigneDto[];

  @IsEmail()
  client_email!: string;
}

export class SupabaseWebhookDto {
  @IsString()
  @IsNotEmpty()
  type!: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => InstanceLignesDto)
  record!: InstanceLignesDto;
}
