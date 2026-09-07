import { IsEnum } from 'class-validator';
import { InstancesStatus } from '../domain/instances.domain';

export class UpdateInstanceStatusDto {
  @IsEnum(InstancesStatus)
  status!: InstancesStatus;
}
