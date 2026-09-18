import { InstancesStatus } from '../../domain/instances.domain';

export class ClientCollectionInstanceDetailImageDto {
  id!: string;
  url!: string;
  createdAt!: string;
}

export class ClientCollectionInstanceDetailProductDto {
  id!: string;
  name!: string;
  description!: string | null;
  imageUrl!: string | null;
}

export class ClientCollectionInstanceDetailDto {
  id!: string;
  customName!: string | null;
  status!: InstancesStatus;
  createdAt!: string;
  product!: ClientCollectionInstanceDetailProductDto;
  images!: ClientCollectionInstanceDetailImageDto[];
}
