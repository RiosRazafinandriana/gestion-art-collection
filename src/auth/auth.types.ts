export type AuthRole = 'admin' | 'client'

export interface AuthUser {
  id: string
  role: AuthRole
}

export interface RegisterClientRequest {
  first_name: string
  last_name: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
  expected_role: AuthRole
}

export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: 'Bearer'
  expires_in: number
}

export interface DecodedAccessToken {
  user: AuthUser
  expiresAt: number
}

export type AuthStatus = 'initializing' | 'anonymous' | 'authenticated' | 'unavailable'
