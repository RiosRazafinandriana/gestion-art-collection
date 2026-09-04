export type RegistrationRequestStatus = 'pending'

export interface RegistrationRequest {
  id: string
  firstName: string
  lastName: string
  email: string
  requestedAt: string
  status: RegistrationRequestStatus
}
