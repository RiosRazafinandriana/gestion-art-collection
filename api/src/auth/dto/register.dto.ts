import {
  IsByteLength,
  IsEmail,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  last_name!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  first_name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @IsByteLength(8, 72)
  password!: string;
}
