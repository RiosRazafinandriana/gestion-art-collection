import type { CollectionProductGroup, CollectionProductSummary } from '../types/collection'
import { apiRequest } from './http'

export type CollectionSortOrder = 'asc' | 'desc'

export interface CollectionGroupsPage {
  groups: CollectionProductGroup[]
  totalGroups: number
  totalItems: number
  page: number
  pageSize: number
}

export interface GetCollectionGroupsOptions {
  accessToken: string
  page: number
  pageSize: number
  search?: string
  sortOrder?: CollectionSortOrder
  signal?: AbortSignal
}

export class InvalidCollectionResponseError extends Error {
  constructor() {
    super('Invalid collection response')
    this.name = 'InvalidCollectionResponseError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isTimestamp(value: unknown): value is string {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value))
}

function isIntegerAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum
}

function validateProduct(value: unknown): CollectionProductSummary {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { id, name, imageUrl } = value

  if (
    !isNonEmptyString(id)
    || !isNonEmptyString(name)
    || (imageUrl !== null && !isNonEmptyString(imageUrl))
  ) {
    throw new InvalidCollectionResponseError()
  }

  return { id, name, imageUrl }
}

function validateGroup(value: unknown): CollectionProductGroup {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { product, quantity, latestAddedAt } = value

  if (!isIntegerAtLeast(quantity, 1) || !isTimestamp(latestAddedAt)) {
    throw new InvalidCollectionResponseError()
  }

  return {
    product: validateProduct(product),
    quantity,
    latestAddedAt,
  }
}

function validatePage(value: unknown): CollectionGroupsPage {
  if (!isRecord(value) || !Array.isArray(value.groups)) {
    throw new InvalidCollectionResponseError()
  }

  const { totalGroups, totalItems, page, pageSize } = value

  if (
    !isIntegerAtLeast(totalGroups, 0)
    || !isIntegerAtLeast(totalItems, 0)
    || !isIntegerAtLeast(page, 1)
    || !isIntegerAtLeast(pageSize, 1)
    || pageSize > 100
    || value.groups.length > pageSize
    || value.groups.length > totalGroups
    || totalItems < totalGroups
  ) {
    throw new InvalidCollectionResponseError()
  }

  return {
    groups: value.groups.map(validateGroup),
    totalGroups,
    totalItems,
    page,
    pageSize,
  }
}

function assertOptions(options: GetCollectionGroupsOptions): void {
  if (!options.accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!isIntegerAtLeast(options.page, 1)) {
    throw new RangeError('Page must be a positive integer')
  }

  if (!isIntegerAtLeast(options.pageSize, 1) || options.pageSize > 100) {
    throw new RangeError('Page size must be an integer between 1 and 100')
  }

  if (options.search !== undefined && options.search.trim().length > 160) {
    throw new RangeError('Collection search must contain at most 160 characters')
  }

  if (options.sortOrder !== undefined && options.sortOrder !== 'asc' && options.sortOrder !== 'desc') {
    throw new RangeError('Invalid collection sort order')
  }
}

export async function getCollectionGroups(
  options: GetCollectionGroupsOptions,
): Promise<CollectionGroupsPage> {
  assertOptions(options)

  const query = new URLSearchParams({
    page: String(options.page),
    page_size: String(options.pageSize),
    sort_by: 'created_at',
    sort_order: options.sortOrder ?? 'desc',
  })
  const search = options.search?.trim()

  if (search) {
    query.set('search', search)
  }

  const response = await apiRequest<unknown>(
    `/instances-product/collection/groups?${query.toString()}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      signal: options.signal,
    },
  )
  const page = validatePage(response)

  if (page.page !== options.page || page.pageSize !== options.pageSize) {
    throw new InvalidCollectionResponseError()
  }

  return page
}
