const SESSION_STORAGE_KEY = 'medusa.auth.session.v1'

interface StoredAuthSession {
  version: 1
  refreshToken: string
}

let volatileRefreshToken: string | null = null

function getSessionStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

export function readStoredRefreshToken(): string | null {
  const storage = getSessionStorage()

  if (!storage) {
    return volatileRefreshToken
  }

  try {
    const rawValue = storage.getItem(SESSION_STORAGE_KEY)

    if (!rawValue) {
      return volatileRefreshToken
    }

    const value = JSON.parse(rawValue) as Partial<StoredAuthSession>

    if (
      value.version !== 1 ||
      typeof value.refreshToken !== 'string' ||
      value.refreshToken.length === 0
    ) {
      storage.removeItem(SESSION_STORAGE_KEY)
      volatileRefreshToken = null
      return null
    }

    volatileRefreshToken = value.refreshToken
    return value.refreshToken
  } catch {
    volatileRefreshToken = null

    try {
      storage.removeItem(SESSION_STORAGE_KEY)
    } catch {
      // Ignore cleanup failures and fall back to an anonymous session.
    }

    return null
  }
}

export function storeRefreshToken(refreshToken: string): void {
  volatileRefreshToken = refreshToken

  try {
    getSessionStorage()?.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ version: 1, refreshToken } satisfies StoredAuthSession),
    )
  } catch {
    // The in-memory fallback keeps the current tab authenticated.
  }
}

export function clearStoredRefreshToken(): void {
  volatileRefreshToken = null

  try {
    getSessionStorage()?.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Nothing else to clear when browser storage is unavailable.
  }
}
