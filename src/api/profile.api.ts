import type { AuthRole } from '../auth/auth.types'
import type {
  ChangePasswordRequest,
  UpdateProfileRequest,
  UserProfile,
} from '../types/profile'
import { apiRequest } from './http'

interface AuthenticatedRequestOptions {
  accessToken: string
  signal?: AbortSignal
}

interface UpdateCurrentUserProfileOptions extends AuthenticatedRequestOptions {
  changes: UpdateProfileRequest
}

interface ChangeCurrentUserPasswordOptions extends AuthenticatedRequestOptions {
  request: ChangePasswordRequest
}

export class InvalidProfileResponseError extends Error {
  constructor() {
    super('Invalid profile response')
    this.name = 'InvalidProfileResponseError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isAuthRole(value: unknown): value is AuthRole {
  return value === 'admin' || value === 'client'
}

function validateProfile(value: unknown): UserProfile {
  if (!isRecord(value)) {
    throw new InvalidProfileResponseError()
  }

  const { id, firstName, lastName, email, role } = value

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(firstName) ||
    !isNonEmptyString(lastName) ||
    !isNonEmptyString(email) ||
    !isAuthRole(role)
  ) {
    throw new InvalidProfileResponseError()
  }

  return { id, firstName, lastName, email, role }
}

function assertAccessToken(accessToken: string): void {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }
}

export async function getCurrentUserProfile({
  accessToken,
  signal,
}: AuthenticatedRequestOptions): Promise<UserProfile> {
  assertAccessToken(accessToken)

  const response = await apiRequest<unknown>('/users/me', {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
    signal,
  })

  return validateProfile(response)
}

export async function updateCurrentUserProfile({
  accessToken,
  changes,
  signal,
}: UpdateCurrentUserProfileOptions): Promise<UserProfile> {
  assertAccessToken(accessToken)

  if (Object.keys(changes).length === 0) {
    throw new TypeError('At least one profile change is required')
  }

  const response = await apiRequest<unknown>('/users/me', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: changes,
    signal,
  })

  return validateProfile(response)
}

export async function changeCurrentUserPassword({
  accessToken,
  request,
  signal,
}: ChangeCurrentUserPasswordOptions): Promise<void> {
  assertAccessToken(accessToken)

  await apiRequest<void>('/auth/password', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: request,
    signal,
  })
}
