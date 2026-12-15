import type { AuthRole } from '../auth/auth.types'

export interface UserProfile {
  id: string
  firstName: string
  lastName: string
  email: string
  role: AuthRole
}

export interface UpdateProfileRequest {
  first_name?: string
  last_name?: string
  email?: string
}

export interface ChangePasswordRequest {
  current_password: string
  new_password: string
}
