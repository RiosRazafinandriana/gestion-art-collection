import type { AuthRole, DecodedAccessToken } from './auth.types'

function isAuthRole(value: unknown): value is AuthRole {
  return value === 'admin' || value === 'client'
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  const binary = window.atob(padded)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))

  return new TextDecoder().decode(bytes)
}

export function decodeAccessToken(token: string): DecodedAccessToken {
  const segments = token.split('.')

  if (segments.length !== 3) {
    throw new Error('Invalid access token')
  }

  let payload: unknown

  try {
    payload = JSON.parse(decodeBase64Url(segments[1])) as unknown
  } catch {
    throw new Error('Invalid access token')
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid access token')
  }

  const { sub, role, exp, token_use: tokenUse } = payload as Record<string, unknown>

  if (
    typeof sub !== 'string' ||
    sub.length === 0 ||
    !isAuthRole(role) ||
    typeof exp !== 'number' ||
    !Number.isSafeInteger(exp) ||
    tokenUse !== 'access'
  ) {
    throw new Error('Invalid access token')
  }

  return {
    user: { id: sub, role },
    expiresAt: exp * 1000,
  }
}
