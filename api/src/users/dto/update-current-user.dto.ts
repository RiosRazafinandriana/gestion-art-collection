import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateCurrentUserDto {
  @IsOptional()
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  first_name?: string;

  @IsOptional()
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  last_name?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;
}
