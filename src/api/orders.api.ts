import type {
  AdminOrderSummary,
  ClientOrderDetail,
  ClientOrderProductSummary,
  ClientOrderSummary,
  OrderClientSummary,
  OrderProductSummary,
  OrderStatus,
  OrderStatusCounts,
} from '../types/order'
import { apiRequest } from './http'

export type OrdersSortBy = 'created_at'
export type OrdersSortOrder = 'asc' | 'desc'

export interface OrdersPage {
  orders: AdminOrderSummary[]
  total: number
  page: number
  page_size: number
  statusCounts: OrderStatusCounts
}

export interface ClientOrdersPage {
  orders: ClientOrderSummary[]
  total: number
  page: number
  page_size: number
  statusCounts: OrderStatusCounts
}

interface GetOrdersOptions {
  accessToken: string
  page: number
  pageSize: number
  statuses?: readonly OrderStatus[]
  search?: string
  sortBy?: OrdersSortBy
  sortOrder?: OrdersSortOrder
  signal?: AbortSignal
}

export type GetAdminOrdersOptions = GetOrdersOptions

export type GetClientOrdersOptions = GetOrdersOptions

export type AdminOrderDecisionStatus = Exclude<OrderStatus, 'pending'>

export interface UpdateAdminOrderStatusOptions {
  accessToken: string
  orderId: string
  status: AdminOrderDecisionStatus
  signal?: AbortSignal
}

export interface CancelClientOrderOptions {
  accessToken: string
  orderId: string
  signal?: AbortSignal
}

export interface ClientOrderRequestOptions {
  accessToken: string
  orderId: string
  signal?: AbortSignal
}

export class InvalidOrdersResponseError extends Error {
  constructor() {
    super('Invalid orders response')
    this.name = 'InvalidOrdersResponseError'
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

function isOrderStatus(value: unknown): value is OrderStatus {
  return value === 'pending'
    || value === 'in_progress'
    || value === 'active'
    || value === 'cancelled'
}

function validateOrderClient(value: unknown): OrderClientSummary {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { id, firstName, lastName, email } = value

  if (
    !isNonEmptyString(id)
    || !isNonEmptyString(firstName)
    || !isNonEmptyString(lastName)
    || !isNonEmptyString(email)
  ) {
    throw new InvalidOrdersResponseError()
  }

  return { id, firstName, lastName, email }
}

function validateOrderProduct(value: unknown): OrderProductSummary {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { id, name, price } = value

  if (!isNonEmptyString(id) || !isNonEmptyString(name) || !isIntegerAtLeast(price, 0)) {
    throw new InvalidOrdersResponseError()
  }

  return { id, name, price }
}

function validateClientOrderProduct(value: unknown): ClientOrderProductSummary {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { id, name, price, imageUrl } = value

  if (
    !isNonEmptyString(id)
    || !isNonEmptyString(name)
    || !isIntegerAtLeast(price, 0)
    || (imageUrl !== null && !isNonEmptyString(imageUrl))
  ) {
    throw new InvalidOrdersResponseError()
  }

  return { id, name, price, imageUrl }
}

function validateOrder(value: unknown): AdminOrderSummary {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { id, client, product, status, createdAt } = value

  if (!isNonEmptyString(id) || !isOrderStatus(status) || !isTimestamp(createdAt)) {
    throw new InvalidOrdersResponseError()
  }

  return {
    id,
    client: validateOrderClient(client),
    product: validateOrderProduct(product),
    status,
    createdAt,
  }
}

function validateClientOrder(value: unknown): ClientOrderSummary {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { id, product, status, createdAt } = value

  if (!isNonEmptyString(id) || !isOrderStatus(status) || !isTimestamp(createdAt)) {
    throw new InvalidOrdersResponseError()
  }

  return {
    id,
    product: validateClientOrderProduct(product),
    status,
    createdAt,
  }
}

function validateClientOrderDetail(value: unknown): ClientOrderDetail {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { id, product, status, createdAt, updatedAt } = value

  if (
    !isNonEmptyString(id)
    || !isOrderStatus(status)
    || !isTimestamp(createdAt)
    || (updatedAt !== null && !isTimestamp(updatedAt))
    || !isRecord(product)
  ) {
    throw new InvalidOrdersResponseError()
  }

  const validatedProduct = validateClientOrderProduct(product)
  const { description } = product

  if (description !== null && typeof description !== 'string') {
    throw new InvalidOrdersResponseError()
  }

  return {
    id,
    product: {
      ...validatedProduct,
      description,
    },
    status,
    createdAt,
    updatedAt,
  }
}

function validateStatusCounts(value: unknown): OrderStatusCounts {
  if (!isRecord(value)) {
    throw new InvalidOrdersResponseError()
  }

  const { pending, in_progress: inProgress, active, cancelled } = value

  if (
    !isIntegerAtLeast(pending, 0)
    || !isIntegerAtLeast(inProgress, 0)
    || !isIntegerAtLeast(active, 0)
    || !isIntegerAtLeast(cancelled, 0)
  ) {
    throw new InvalidOrdersResponseError()
  }

  return {
    pending,
    in_progress: inProgress,
    active,
    cancelled,
  }
}

function validateOrdersPage(value: unknown): OrdersPage {
  if (!isRecord(value) || !Array.isArray(value.orders)) {
    throw new InvalidOrdersResponseError()
  }

  const { total, page, page_size: pageSize, statusCounts } = value

  if (
    !isIntegerAtLeast(total, 0)
    || !isIntegerAtLeast(page, 1)
    || !isIntegerAtLeast(pageSize, 1)
    || pageSize > 100
    || value.orders.length > pageSize
    || value.orders.length > total
  ) {
    throw new InvalidOrdersResponseError()
  }

  return {
    orders: value.orders.map(validateOrder),
    total,
    page,
    page_size: pageSize,
    statusCounts: validateStatusCounts(statusCounts),
  }
}

function validateClientOrdersPage(value: unknown): ClientOrdersPage {
  if (!isRecord(value) || !Array.isArray(value.orders)) {
    throw new InvalidOrdersResponseError()
  }

  const { total, page, page_size: pageSize, statusCounts } = value

  if (
    !isIntegerAtLeast(total, 0)
    || !isIntegerAtLeast(page, 1)
    || !isIntegerAtLeast(pageSize, 1)
    || pageSize > 100
    || value.orders.length > pageSize
    || value.orders.length > total
  ) {
    throw new InvalidOrdersResponseError()
  }

  return {
    orders: value.orders.map(validateClientOrder),
    total,
    page,
    page_size: pageSize,
    statusCounts: validateStatusCounts(statusCounts),
  }
}

function assertRequestOptions({
  accessToken,
  page,
  pageSize,
  statuses,
  search,
  sortBy,
  sortOrder,
}: GetOrdersOptions): void {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!isIntegerAtLeast(page, 1)) {
    throw new RangeError('Page must be a positive integer')
  }

  if (!isIntegerAtLeast(pageSize, 1) || pageSize > 100) {
    throw new RangeError('Page size must be an integer between 1 and 100')
  }

  if (statuses !== undefined && (statuses.length === 0 || statuses.some((status) => !isOrderStatus(status)))) {
    throw new RangeError('Order statuses must contain at least one valid status')
  }

  if (search !== undefined && search.trim().length > 160) {
    throw new RangeError('Order search must contain at most 160 characters')
  }

  if (sortBy !== undefined && sortBy !== 'created_at') {
    throw new RangeError('Invalid orders sort field')
  }

  if (sortOrder !== undefined && sortOrder !== 'asc' && sortOrder !== 'desc') {
    throw new RangeError('Invalid orders sort order')
  }
}

function buildOrdersQuery(options: GetOrdersOptions): URLSearchParams {
  const query = new URLSearchParams({
    page: String(options.page),
    page_size: String(options.pageSize),
  })

  if (options.statuses) {
    query.set('statuses', options.statuses.join(','))
  }

  const search = options.search?.trim()

  if (search) {
    query.set('search', search)
  }

  if (options.sortBy) {
    query.set('sort_by', options.sortBy)
  }

  if (options.sortOrder) {
    query.set('sort_order', options.sortOrder)
  }

  return query
}

export async function getAdminOrders(options: GetAdminOrdersOptions): Promise<OrdersPage> {
  assertRequestOptions(options)
  const query = buildOrdersQuery(options)

  const response = await apiRequest<unknown>(`/instances-product/orders?${query.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${options.accessToken}`,
    },
    signal: options.signal,
  })

  const page = validateOrdersPage(response)

  if (page.page !== options.page || page.page_size !== options.pageSize) {
    throw new InvalidOrdersResponseError()
  }

  return page
}

export async function getClientOrders(
  options: GetClientOrdersOptions,
): Promise<ClientOrdersPage> {
  assertRequestOptions(options)
  const query = buildOrdersQuery(options)
  const response = await apiRequest<unknown>(
    `/instances-product/orders?${query.toString()}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${options.accessToken}`,
      },
      signal: options.signal,
    },
  )
  const page = validateClientOrdersPage(response)

  if (page.page !== options.page || page.page_size !== options.pageSize) {
    throw new InvalidOrdersResponseError()
  }

  return page
}

export async function getClientOrder({
  accessToken,
  orderId,
  signal,
}: ClientOrderRequestOptions): Promise<ClientOrderDetail> {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!orderId.trim()) {
    throw new TypeError('An order ID is required')
  }

  const response = await apiRequest<unknown>(
    `/instances-product/orders/${encodeURIComponent(orderId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal,
    },
  )

  return validateClientOrderDetail(response)
}

export function updateAdminOrderStatus({
  accessToken,
  orderId,
  status,
  signal,
}: UpdateAdminOrderStatusOptions): Promise<void> {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!orderId.trim()) {
    throw new TypeError('An order ID is required')
  }

  if (status !== 'in_progress' && status !== 'active' && status !== 'cancelled') {
    throw new RangeError('Invalid admin order decision status')
  }

  return apiRequest<void>(`/instances-product/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: { status },
    signal,
  })
}

export function cancelClientOrder({
  accessToken,
  orderId,
  signal,
}: CancelClientOrderOptions): Promise<void> {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!orderId.trim()) {
    throw new TypeError('An order ID is required')
  }

  return apiRequest<void>(`/instances-product/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: { status: 'cancelled' },
    signal,
  })
}
