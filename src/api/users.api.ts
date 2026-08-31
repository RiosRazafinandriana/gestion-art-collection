import type {
  RegistrationRequest,
  RegistrationRequestStatus,
} from '../types/registration-request'
import { apiRequest } from './http'

export interface ClientByStatus {
  id: string
  firstName: string
  lastName: string
  email: string
  status: RegistrationRequestStatus
  createdAt: string
  validatedAt: string | null
}

export interface ClientsByStatusPage {
  clients: ClientByStatus[]
  total: number
  page: number
  page_size: number
}

export interface GetClientsByStatusOptions {
  accessToken: string
  status: RegistrationRequestStatus
  page: number
  pageSize: number
  signal?: AbortSignal
}

export type RegistrationDecisionStatus = 'active' | 'rejected'

export interface ProcessRegistrationDecisionOptions {
  accessToken: string
  userId: string
  status: RegistrationDecisionStatus
  signal?: AbortSignal
}

export type GetPendingRegistrationRequestsOptions = Omit<
  GetClientsByStatusOptions,
  'status'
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
    status !== 'pending' ||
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
  status,
  page,
  pageSize,
}: GetClientsByStatusOptions): void {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  if (status !== 'pending') {
    throw new RangeError('Only pending clients can be requested')
  }

  if (!isIntegerAtLeast(page, 1)) {
    throw new RangeError('Page must be a positive integer')
  }

  if (!isIntegerAtLeast(pageSize, 1) || pageSize > 100) {
    throw new RangeError('Page size must be an integer between 1 and 100')
  }
}

export function mapClientToRegistrationRequest(client: ClientByStatus): RegistrationRequest {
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
    statuses: options.status,
    page: String(options.page),
    page_size: String(options.pageSize),
  })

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
    status: 'pending',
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
