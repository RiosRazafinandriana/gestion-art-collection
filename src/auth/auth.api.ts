import { apiRequest } from '../api/http'
import type {
  LoginRequest,
  RegisterClientRequest,
  TokenPair,
} from './auth.types'

interface RegisterResponse {
  message: string
}

export class InvalidAuthResponseError extends Error {
  constructor() {
    super('Invalid authentication response')
    this.name = 'InvalidAuthResponseError'
  }
}

function validateTokenPair(value: unknown): TokenPair {
  if (!value || typeof value !== 'object') {
    throw new InvalidAuthResponseError()
  }

  const candidate = value as Partial<TokenPair>

  if (
    typeof candidate.access_token !== 'string' ||
    candidate.access_token.length === 0 ||
    typeof candidate.refresh_token !== 'string' ||
    candidate.refresh_token.length === 0 ||
    candidate.token_type !== 'Bearer' ||
    typeof candidate.expires_in !== 'number' ||
    !Number.isFinite(candidate.expires_in) ||
    candidate.expires_in <= 0
  ) {
    throw new InvalidAuthResponseError()
  }

  return candidate as TokenPair
}

export async function registerClient(
  request: RegisterClientRequest,
): Promise<void> {
  await apiRequest<RegisterResponse>('/auth/register', {
    method: 'POST',
    body: request,
  })
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiRequest<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

export async function resetPassword(request: {
  token: string
  new_password: string
}): Promise<void> {
  await apiRequest<void>('/auth/reset-password', {
    method: 'POST',
    body: request,
  })
}

export async function login(request: LoginRequest): Promise<TokenPair> {
  const response = await apiRequest<unknown>('/auth/login', {
    method: 'POST',
    body: request,
  })

  return validateTokenPair(response)
}

export async function refreshAuthSession(
  refreshToken: string,
): Promise<TokenPair> {
  const response = await apiRequest<unknown>('/auth/refresh', {
    method: 'POST',
    body: { refresh_token: refreshToken },
  })

  return validateTokenPair(response)
}

export async function logoutAuthSession(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  await apiRequest<void>('/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: { refresh_token: refreshToken },
  })
}
