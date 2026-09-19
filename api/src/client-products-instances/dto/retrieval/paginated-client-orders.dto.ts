import { InstancesStatus } from '../../domain/instances.domain';

export class ClientOrderProductDto {
  id!: string;
  name!: string;
  price!: number;
  imageUrl!: string | null;
}

export class ClientOrderDto {
  id!: string;
  product!: ClientOrderProductDto;
  status!: InstancesStatus;
  createdAt!: string;
}

export class ClientOrderStatusCountsDto {
  pending!: number;
  in_progress!: number;
  active!: number;
  cancelled!: number;
}

export class PaginatedClientOrdersDto {
  orders!: ClientOrderDto[];
  total!: number;
  page!: number;
  page_size!: number;
  statusCounts!: ClientOrderStatusCountsDto;
}
