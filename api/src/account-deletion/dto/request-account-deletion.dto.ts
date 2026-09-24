import { IsByteLength, IsString } from 'class-validator';

export class RequestAccountDeletionDto {
  @IsString()
  @IsByteLength(8, 72)
  current_password!: string;
}
