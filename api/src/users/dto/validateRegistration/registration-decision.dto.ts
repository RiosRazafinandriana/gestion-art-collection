import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { RegistrationDecisionStatus } from '../../registration-decision-status.enum';

export class RegistrationDecisionDto {
  @IsNotEmpty()
  @IsUUID()
  userId!: string;

  @IsNotEmpty()
  @IsEnum(RegistrationDecisionStatus)
  status!: RegistrationDecisionStatus;
}
