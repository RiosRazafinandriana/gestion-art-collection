import { IsByteLength, IsString } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsByteLength(8, 72)
  current_password!: string;

  @IsString()
  @IsByteLength(8, 72)
  new_password!: string;
}
