export class ClientCollectionGroupProductDto {
  id!: string;
  name!: string;
  imageUrl!: string | null;
}

export class ClientCollectionGroupDto {
  product!: ClientCollectionGroupProductDto;
  quantity!: number;
  latestAddedAt!: string;
}

export class PaginatedClientCollectionGroupsDto {
  groups!: ClientCollectionGroupDto[];
  totalGroups!: number;
  totalItems!: number;
  page!: number;
  pageSize!: number;
}
