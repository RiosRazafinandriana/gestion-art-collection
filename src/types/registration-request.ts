import type { ClientStatus } from './client'

export type RegistrationRequestStatus = Extract<ClientStatus, 'pending'>

export interface RegistrationRequest {
  id: string
  firstName: string
  lastName: string
  email: string
  requestedAt: string
  status: RegistrationRequestStatus
}
