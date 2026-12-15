import { IsEnum } from 'class-validator';
import { ClientManagementStatus } from '../client-management-status.enum';

export class UpdateClientStatusDto {
  @IsEnum(ClientManagementStatus)
  status!: ClientManagementStatus;
}
