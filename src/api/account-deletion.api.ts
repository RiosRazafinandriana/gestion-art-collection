import { apiRequest } from './http'

export interface AccountDeletionSchedule {
  scheduledFor: string
}

interface RequestAccountDeletionOptions {
  accessToken: string
  currentPassword: string
  signal?: AbortSignal
}

interface CancelAccountDeletionRequest {
  email: string
  password: string
}

export class InvalidAccountDeletionResponseError extends Error {
  constructor() {
    super('Invalid account deletion response')
    this.name = 'InvalidAccountDeletionResponseError'
  }
}

function validateSchedule(value: unknown): AccountDeletionSchedule {
  if (!value || typeof value !== 'object') {
    throw new InvalidAccountDeletionResponseError()
  }

  const scheduledFor = (value as { scheduledFor?: unknown }).scheduledFor

  if (
    typeof scheduledFor !== 'string' ||
    !scheduledFor.trim() ||
    Number.isNaN(Date.parse(scheduledFor))
  ) {
    throw new InvalidAccountDeletionResponseError()
  }

  return { scheduledFor }
}

export async function requestAccountDeletion({
  accessToken,
  currentPassword,
  signal,
}: RequestAccountDeletionOptions): Promise<AccountDeletionSchedule> {
  if (!accessToken.trim()) {
    throw new TypeError('An access token is required')
  }

  const response = await apiRequest<unknown>('/users/me/deletion-request', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: { current_password: currentPassword },
    signal,
  })

  return validateSchedule(response)
}

export async function cancelAccountDeletion(
  request: CancelAccountDeletionRequest,
  signal?: AbortSignal,
): Promise<void> {
  await apiRequest<void>('/auth/cancel-account-deletion', {
    method: 'POST',
    body: {
      email: request.email.trim().toLowerCase(),
      password: request.password,
    },
    signal,
  })
}
