import type {
  CollectionInstance,
  CollectionInstanceImage,
  CollectionInstanceProduct,
  CollectionInstanceStatus,
  CollectionProductGroup,
  CollectionProductSummary,
} from '../types/collection'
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

export interface CollectionInstancesPage {
  instances: CollectionInstance[]
  total: number
  page: number
  pageSize: number
}

export interface GetCollectionInstancesOptions {
  accessToken: string
  productId: string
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

const collectionInstanceStatuses: readonly CollectionInstanceStatus[] = [
  'pending',
  'in_progress',
  'active',
  'inactive',
]

function isCollectionInstanceStatus(value: unknown): value is CollectionInstanceStatus {
  return typeof value === 'string'
    && collectionInstanceStatuses.includes(value as CollectionInstanceStatus)
}

function validateInstanceImage(value: unknown): CollectionInstanceImage {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { id, url, created_at: createdAt } = value

  if (!isNonEmptyString(id) || !isNonEmptyString(url) || !isTimestamp(createdAt)) {
    throw new InvalidCollectionResponseError()
  }

  return { id, url, createdAt }
}

function validateInstanceProduct(value: unknown): CollectionInstanceProduct {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { id, name, price, image_url: imageUrl } = value

  if (
    !isNonEmptyString(id)
    || !isNonEmptyString(name)
    || typeof price !== 'number'
    || !Number.isFinite(price)
    || (imageUrl !== null && !isNonEmptyString(imageUrl))
  ) {
    throw new InvalidCollectionResponseError()
  }

  return { id, name, price, imageUrl }
}

function validateInstance(value: unknown): CollectionInstance {
  if (!isRecord(value) || !Array.isArray(value.images)) {
    throw new InvalidCollectionResponseError()
  }

  const {
    id,
    custom_name: customName,
    status,
    created_at: createdAt,
    product,
  } = value

  if (
    !isNonEmptyString(id)
    || (customName !== null && !isNonEmptyString(customName))
    || !isCollectionInstanceStatus(status)
    || !isTimestamp(createdAt)
  ) {
    throw new InvalidCollectionResponseError()
  }

  const images = value.images.map(validateInstanceImage)

  if (images.some((image, index) => (
    index > 0
    && Date.parse(images[index - 1].createdAt) < Date.parse(image.createdAt)
  ))) {
    throw new InvalidCollectionResponseError()
  }

  return {
    id,
    customName,
    status,
    createdAt,
    product: validateInstanceProduct(product),
    images,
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

function validateInstancesPage(value: unknown): CollectionInstancesPage {
  if (!isRecord(value) || !Array.isArray(value.collection)) {
    throw new InvalidCollectionResponseError()
  }

  const { total, page, page_size: pageSize } = value

  if (
    !isIntegerAtLeast(total, 0)
    || !isIntegerAtLeast(page, 1)
    || !isIntegerAtLeast(pageSize, 1)
    || pageSize > 100
    || value.collection.length > pageSize
    || value.collection.length > total
  ) {
    throw new InvalidCollectionResponseError()
  }

  return {
    instances: value.collection.map(validateInstance),
    total,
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

function assertInstanceOptions(options: GetCollectionInstancesOptions): void {
  assertOptions(options)

  if (!options.productId.trim()) {
    throw new TypeError('A product id is required')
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

export async function getCollectionInstances(
  options: GetCollectionInstancesOptions,
): Promise<CollectionInstancesPage> {
  assertInstanceOptions(options)

  const query = new URLSearchParams({
    product_id: options.productId,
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
    `/instances-product/collection?${query.toString()}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      signal: options.signal,
    },
  )
  const page = validateInstancesPage(response)

  if (page.page !== options.page || page.pageSize !== options.pageSize) {
    throw new InvalidCollectionResponseError()
  }

  return page
}
