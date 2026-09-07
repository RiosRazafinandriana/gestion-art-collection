export type ClientStatus = 'pending' | 'active' | 'rejected' | 'suspended'

export type ManagedClientStatus = Extract<ClientStatus, 'active' | 'suspended'>

export interface ClientSummary {
  id: string
  firstName: string
  lastName: string
  email: string
  status: ClientStatus
  createdAt: string
  validatedAt: string | null
}
