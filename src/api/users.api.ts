import type {
  RegistrationRequest,
} from '../types/registration-request'
import type { ClientStatus, ClientSummary } from '../types/client'
import { apiRequest } from './http'

export type ClientByStatus = ClientSummary

export type ClientsSortBy = 'name' | 'created_at'
export type ClientsSortOrder = 'asc' | 'desc'

export interface ClientsByStatusPage {
  clients: ClientByStatus[]
  total: number
  page: number
  page_size: number
}

export interface GetClientsByStatusOptions {
  accessToken: string
  statuses: readonly ClientStatus[]
  page: number
  pageSize: number
  search?: string
  sortBy?: ClientsSortBy
  sortOrder?: ClientsSortOrder
  signal?: AbortSignal
}

export type RegistrationDecisionStatus = 'active' | 'rejected'

export interface ProcessRegistrationDecisionOptions {
  accessToken: string
  userId: string
  status: RegistrationDecisionStatus
  signal?: AbortSignal
}

export interface SuspendClientOptions {
  accessToken: string
  clientId: string
  signal?: AbortSignal
}

export type GetPendingRegistrationRequestsOptions = Omit<
  GetClientsByStatusOptions,
  'statuses' | 'search'
>

export interface RegistrationRequestsPage {
  requests: RegistrationRequest[]
  total: number
  page: number
  pageSize: number
}

export class InvalidClientsResponseError extends Error {
  constructor() {
    super('Invalid clients response')
    this.name = 'InvalidClientsResponseError'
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

function isClientStatus(value: unknown): value is ClientStatus {
  return value === 'pending'
    || value === 'active'
    || value === 'rejected'
    || value === 'suspended'
}

function validateClient(value: unknown): ClientByStatus {
  if (!isRecord(value)) {
    throw new InvalidClientsResponseError()
  }

  const { id, firstName, lastName, email, status, createdAt, validatedAt } = value

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(firstName) ||
    !isNonEmptyString(lastName) ||
    !isNonEmptyString(email) ||
    !isClientStatus(status) ||
    !isTimestamp(createdAt) ||
    (validatedAt !== null && !isTimestamp(validatedAt))
  ) {
    throw new InvalidClientsResponseError()
  }

  return {
    id,
    firstName,
    lastName,
    email,
    status,
    createdAt,
    validatedAt,
  }
}

function validateClientsPage(value: unknown): ClientsByStatusPage {
  if (!isRecord(value) || !Array.isArray(value.clients)) {
    throw new InvalidClientsResponseError()
  }

  const { total, page, page_size: pageSize } = value

  if (
    !isIntegerAtLeast(total, 0) ||
    !isIntegerAtLeast(page, 1) ||
    !isIntegerAtLeast(pageSize, 1) ||
    pageSize > 100 ||
    value.clients.length > pageSize ||
    value.clients.length > total
  ) {
    throw new InvalidClientsResponseError()
  }

  return {
    clients: value.clients.map(validateClient),
    total,
    page,
    page_size: pageSize,
  }
}

function assertRequestOptions({
  accessToken,
  statuses,
  page,
  pageSize,
  sortBy,
  sortOrder,
}: GetClientsByStatusOptions): void {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (statuses.length === 0 || statuses.some((status) => !isClientStatus(status))) {
    throw new RangeError('At least one valid client status is required')
  }

  if (!isIntegerAtLeast(page, 1)) {
    throw new RangeError('Page must be a positive integer')
  }

  if (!isIntegerAtLeast(pageSize, 1) || pageSize > 100) {
    throw new RangeError('Page size must be an integer between 1 and 100')
  }

  if (sortBy !== undefined && sortBy !== 'name' && sortBy !== 'created_at') {
    throw new RangeError('Invalid clients sort field')
  }

  if (sortOrder !== undefined && sortOrder !== 'asc' && sortOrder !== 'desc') {
    throw new RangeError('Invalid clients sort order')
  }
}

export function mapClientToRegistrationRequest(client: ClientByStatus): RegistrationRequest {
  if (client.status !== 'pending') {
    throw new InvalidClientsResponseError()
  }

  return {
    id: client.id,
    firstName: client.firstName,
    lastName: client.lastName,
    email: client.email,
    requestedAt: client.createdAt,
    status: client.status,
  }
}

export async function getClientsByStatus(
  options: GetClientsByStatusOptions,
): Promise<ClientsByStatusPage> {
  assertRequestOptions(options)

  const query = new URLSearchParams({
    statuses: options.statuses.join(','),
    page: String(options.page),
    page_size: String(options.pageSize),
  })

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

  const response = await apiRequest<unknown>(`/users/clients?${query.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${options.accessToken}`,
    },
    signal: options.signal,
  })

  const page = validateClientsPage(response)

  if (page.page !== options.page || page.page_size !== options.pageSize) {
    throw new InvalidClientsResponseError()
  }

  return page
}

export async function getPendingRegistrationRequests(
  options: GetPendingRegistrationRequestsOptions,
): Promise<RegistrationRequestsPage> {
  const response = await getClientsByStatus({
    ...options,
    statuses: ['pending'],
  })

  return {
    requests: response.clients.map(mapClientToRegistrationRequest),
    total: response.total,
    page: response.page,
    pageSize: response.page_size,
  }
}

export function processRegistrationDecision({
  accessToken,
  userId,
  status,
  signal,
}: ProcessRegistrationDecisionOptions): Promise<void> {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!userId.trim()) {
    throw new TypeError('A user ID is required')
  }

  if (status !== 'active' && status !== 'rejected') {
    throw new RangeError('Registration decision must be active or rejected')
  }

  return apiRequest<void>('/users', {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: {
      userId,
      status,
    },
    signal,
  })
}

export function suspendClient({
  accessToken,
  clientId,
  signal,
}: SuspendClientOptions): Promise<void> {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (!clientId.trim()) {
    throw new TypeError('A client ID is required')
  }

  return apiRequest<void>(`/users/clients/${encodeURIComponent(clientId)}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: {
      status: 'suspended',
    },
    signal,
  })
}
