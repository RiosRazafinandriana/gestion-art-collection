import type {
  CollectionInstance,
  CollectionInstanceDetail,
  CollectionInstanceDetailProduct,
  CollectionInstanceImage,
  CollectionInstanceProduct,
  CollectionProductGroup,
  CollectionProductSummary,
} from '../types/collection'
import { apiRequest } from './http'

export type CollectionSortOrder = 'asc' | 'desc'

export const MAX_COLLECTION_IMAGES_PER_UPLOAD = 10
export const MAX_COLLECTION_IMAGE_SIZE_BYTES = 10 * 1024 * 1024
export const MAX_COLLECTION_CUSTOM_NAME_LENGTH = 255
export const ALLOWED_COLLECTION_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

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

export interface CollectionInstanceRequestOptions {
  accessToken: string
  instanceId: string
  signal?: AbortSignal
}

export interface AddCollectionInstanceImagesOptions
  extends CollectionInstanceRequestOptions {
  files: readonly File[]
}

export interface DeleteCollectionInstanceImageOptions
  extends CollectionInstanceRequestOptions {
  imageId: string
}

export interface UpdateCollectionInstanceCustomNameOptions
  extends CollectionInstanceRequestOptions {
  customName: string | null
}

export interface AddCollectionInstanceImagesResult {
  images: CollectionInstanceImage[]
}

export interface UpdateCollectionInstanceCustomNameResult {
  customName: string | null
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

function validateDetailImage(value: unknown): CollectionInstanceImage {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { id, url, createdAt } = value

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

function validateInstanceDetailProduct(value: unknown): CollectionInstanceDetailProduct {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { id, name, description, imageUrl } = value

  if (
    !isNonEmptyString(id)
    || !isNonEmptyString(name)
    || (description !== null && typeof description !== 'string')
    || (imageUrl !== null && !isNonEmptyString(imageUrl))
  ) {
    throw new InvalidCollectionResponseError()
  }

  return { id, name, description, imageUrl }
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
    || status !== 'active'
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

function validateInstanceDetail(value: unknown): CollectionInstanceDetail {
  if (!isRecord(value) || !Array.isArray(value.images)) {
    throw new InvalidCollectionResponseError()
  }

  const { id, customName, status, createdAt, product } = value

  if (
    !isNonEmptyString(id)
    || (customName !== null && !isNonEmptyString(customName))
    || status !== 'active'
    || !isTimestamp(createdAt)
  ) {
    throw new InvalidCollectionResponseError()
  }

  const images = value.images.map(validateDetailImage)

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
    product: validateInstanceDetailProduct(product),
    images,
  }
}

function validateAddedImages(value: unknown): AddCollectionInstanceImagesResult {
  if (!isRecord(value) || !Array.isArray(value.images)) {
    throw new InvalidCollectionResponseError()
  }

  return { images: value.images.map(validateDetailImage) }
}

function validateUpdatedCustomName(
  value: unknown,
): UpdateCollectionInstanceCustomNameResult {
  if (!isRecord(value)) {
    throw new InvalidCollectionResponseError()
  }

  const { customName } = value

  if (
    customName !== null
    && (
      !isNonEmptyString(customName)
      || customName !== customName.trim()
      || customName.length > MAX_COLLECTION_CUSTOM_NAME_LENGTH
    )
  ) {
    throw new InvalidCollectionResponseError()
  }

  return { customName }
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

function assertInstanceRequestOptions(options: CollectionInstanceRequestOptions): void {
  if (!options.accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!options.instanceId.trim()) {
    throw new TypeError('An instance id is required')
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

export async function getCollectionInstance(
  options: CollectionInstanceRequestOptions,
): Promise<CollectionInstanceDetail> {
  assertInstanceRequestOptions(options)

  const response = await apiRequest<unknown>(
    `/instances-product/${encodeURIComponent(options.instanceId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      signal: options.signal,
    },
  )

  return validateInstanceDetail(response)
}

export async function addCollectionInstanceImages(
  options: AddCollectionInstanceImagesOptions,
): Promise<AddCollectionInstanceImagesResult> {
  assertInstanceRequestOptions(options)

  if (options.files.length === 0) {
    throw new RangeError('At least one image is required')
  }

  if (options.files.length > MAX_COLLECTION_IMAGES_PER_UPLOAD) {
    throw new RangeError('Too many images')
  }

  for (const file of options.files) {
    if (!ALLOWED_COLLECTION_IMAGE_TYPES.some((type) => type === file.type)) {
      throw new TypeError('Unsupported image type')
    }

    if (file.size > MAX_COLLECTION_IMAGE_SIZE_BYTES) {
      throw new RangeError('Image is too large')
    }
  }

  const formData = new FormData()

  for (const file of options.files) {
    formData.append('images', file)
  }

  const response = await apiRequest<unknown>(
    `/instances-product/${encodeURIComponent(options.instanceId)}/images`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      body: formData,
      signal: options.signal,
    },
  )

  return validateAddedImages(response)
}

export async function deleteCollectionInstanceImage(
  options: DeleteCollectionInstanceImageOptions,
): Promise<void> {
  assertInstanceRequestOptions(options)

  if (!options.imageId.trim()) {
    throw new TypeError('An image id is required')
  }

  return apiRequest<void>(
    `/instances-product/${encodeURIComponent(options.instanceId)}/images/${encodeURIComponent(options.imageId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      signal: options.signal,
    },
  )
}

export async function removeCollectionInstance(
  options: CollectionInstanceRequestOptions,
): Promise<void> {
  assertInstanceRequestOptions(options)

  return apiRequest<void>(
    `/instances-product/collection/${encodeURIComponent(options.instanceId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      signal: options.signal,
    },
  )
}

export async function updateCollectionInstanceCustomName(
  options: UpdateCollectionInstanceCustomNameOptions,
): Promise<UpdateCollectionInstanceCustomNameResult> {
  assertInstanceRequestOptions(options)

  const customName = options.customName === null
    ? null
    : options.customName.trim()

  if (customName !== null && customName.length === 0) {
    throw new RangeError('A custom name cannot be empty')
  }

  if (
    customName !== null
    && customName.length > MAX_COLLECTION_CUSTOM_NAME_LENGTH
  ) {
    throw new RangeError(
      `A custom name must contain at most ${MAX_COLLECTION_CUSTOM_NAME_LENGTH} characters`,
    )
  }

  const response = await apiRequest<unknown>(
    `/instances-product/${encodeURIComponent(options.instanceId)}/custom-name`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      body: { customName },
      signal: options.signal,
    },
  )

  return validateUpdatedCustomName(response)
}
