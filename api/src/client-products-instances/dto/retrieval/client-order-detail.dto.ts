import { InstancesStatus } from '../../domain/instances.domain';

export class ClientOrderDetailProductDto {
  id!: string;
  name!: string;
  description!: string | null;
  price!: number;
  imageUrl!: string | null;
}

export class ClientOrderDetailDto {
  id!: string;
  status!: InstancesStatus;
  createdAt!: string;
  updatedAt!: string | null;
  product!: ClientOrderDetailProductDto;
}
