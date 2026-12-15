import type { Request } from 'express';
import type { Role } from '../common/auth/role.enum';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
  authVersion: number;
  issuedAt: number;
  token_use: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
  authVersion: number;
  issuedAt: number;
  token_use: 'refresh';
  exp: number;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
}

export interface AuthPrincipal {
  userId: string;
  role: Role;
}

export type AuthenticatedRequest = Request & {
  user: AuthPrincipal;
};

export type PossiblyAuthenticatedRequest = Request & {
  user?: AuthPrincipal;
};
