import { InstancesStatus } from '../../domain/instances.domain';

export class AdminOrderClientDto {
  id!: string;
  firstName!: string;
  lastName!: string;
  email!: string;
}

export class AdminOrderProductDto {
  id!: string;
  name!: string;
  price!: number;
}

export class AdminOrderDto {
  id!: string;
  client!: AdminOrderClientDto;
  product!: AdminOrderProductDto;
  status!: InstancesStatus;
  createdAt!: string;
}

export class AdminOrderStatusCountsDto {
  pending!: number;
  in_progress!: number;
  active!: number;
  cancelled!: number;
}

export class PaginatedAdminOrdersDto {
  orders!: AdminOrderDto[];
  total!: number;
  page!: number;
  page_size!: number;
  statusCounts!: AdminOrderStatusCountsDto;
}
