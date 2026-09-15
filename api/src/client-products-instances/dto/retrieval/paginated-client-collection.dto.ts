import { InstancesStatus } from '../../domain/instances.domain';

export class ClientCollectionImageDto {
  id!: string;
  url!: string;
  created_at!: string;
}

export class ClientCollectionProductDto {
  id!: string;
  name!: string;
  price!: number;
  image_url!: string | null;
}

export class ClientCollectionItemDto {
  id!: string;
  custom_name!: string | null;
  status!: InstancesStatus;
  created_at!: string;
  product!: ClientCollectionProductDto;
  images!: ClientCollectionImageDto[];
}

export class PaginatedClientCollectionDto {
  collection!: ClientCollectionItemDto[];
  total!: number;
  page!: number;
  page_size!: number;
}
