import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../api/http'
import {
  InvalidAuthResponseError,
  login as loginRequest,
  logoutAuthSession,
  refreshAuthSession,
} from './auth.api'
import {
  clearStoredRefreshToken,
  readStoredRefreshToken,
  storeRefreshToken,
} from './auth.storage'
import { decodeAccessToken } from './auth-token'
import type { AuthRole, AuthStatus, AuthUser, TokenPair } from './auth.types'

const REFRESH_EARLY_MS = 60_000

interface AuthState {
  status: AuthStatus
  user: AuthUser | null
  accessToken: string | null
  expiresAt: number | null
  sessionError: string | null
}

interface AuthContextValue extends AuthState {
  signIn: (
    email: string,
    password: string,
    expectedRole: AuthRole,
  ) => Promise<AuthUser>
  refreshSession: () => Promise<AuthUser | null>
  signOut: () => Promise<void>
  clearLocalSession: () => void
}

const initialState: AuthState = {
  status: 'initializing',
  user: null,
  accessToken: null,
  expiresAt: null,
  sessionError: null,
}

const anonymousState: AuthState = {
  status: 'anonymous',
  user: null,
  accessToken: null,
  expiresAt: null,
  sessionError: null,
}

const AuthContext = createContext<AuthContextValue | null>(null)

let sharedRefreshRequest: Promise<TokenPair> | null = null

function refreshSingleFlight(refreshToken: string): Promise<TokenPair> {
  if (sharedRefreshRequest) {
    return sharedRefreshRequest
  }

  const request = refreshAuthSession(refreshToken)
  const trackedRequest = request.finally(() => {
    if (sharedRefreshRequest === trackedRequest) {
      sharedRefreshRequest = null
    }
  })

  sharedRefreshRequest = trackedRequest
  return trackedRequest
}

function shouldClearSessionAfterRefreshError(error: unknown): boolean {
  return (
    error instanceof InvalidAuthResponseError ||
    (error instanceof ApiError && error.status >= 400 && error.status < 500)
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState)
  const refreshTokenRef = useRef<string | null>(null)
  const stateRef = useRef<AuthState>(initialState)
  const sessionRevisionRef = useRef(0)

  const updateState = useCallback((nextState: AuthState) => {
    stateRef.current = nextState
    setState(nextState)
  }, [])

  const clearSession = useCallback(() => {
    sessionRevisionRef.current += 1
    refreshTokenRef.current = null
    clearStoredRefreshToken()
    updateState(anonymousState)
  }, [updateState])

  const applyTokenPair = useCallback(
    (tokens: TokenPair): AuthUser => {
      const decodedToken = decodeAccessToken(tokens.access_token)

      if (decodedToken.expiresAt <= Date.now()) {
        throw new InvalidAuthResponseError()
      }

      storeRefreshToken(tokens.refresh_token)
      refreshTokenRef.current = tokens.refresh_token
      updateState({
        status: 'authenticated',
        user: decodedToken.user,
        accessToken: tokens.access_token,
        expiresAt: decodedToken.expiresAt,
        sessionError: null,
      })

      return decodedToken.user
    },
    [updateState],
  )

  const handleRefreshFailure = useCallback(
    (error: unknown) => {
      if (shouldClearSessionAfterRefreshError(error)) {
        clearSession()
        return
      }

      const currentState = stateRef.current
      updateState({
        ...currentState,
        status: 'unavailable',
        sessionError:
          'Impossible de renouveler la session. Veuillez vous reconnecter.',
      })
    },
    [clearSession, updateState],
  )

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    const refreshToken = refreshTokenRef.current ?? readStoredRefreshToken()

    if (!refreshToken) {
      clearSession()
      return null
    }

    refreshTokenRef.current = refreshToken
    const sessionRevision = sessionRevisionRef.current

    try {
      const tokens = await refreshSingleFlight(refreshToken)

      if (sessionRevision !== sessionRevisionRef.current) {
        return null
      }

      return applyTokenPair(tokens)
    } catch (error) {
      if (sessionRevision === sessionRevisionRef.current) {
        handleRefreshFailure(error)
      }

      throw error
    }
  }, [applyTokenPair, clearSession, handleRefreshFailure])

  const signIn = useCallback(
    async (
      email: string,
      password: string,
      expectedRole: AuthRole,
    ): Promise<AuthUser> => {
      clearSession()
      const sessionRevision = sessionRevisionRef.current
      const tokens = await loginRequest({
        email: email.trim(),
        password,
        expected_role: expectedRole,
      })

      if (sessionRevision !== sessionRevisionRef.current) {
        throw new Error('Authentication request was superseded')
      }

      return applyTokenPair(tokens)
    },
    [applyTokenPair, clearSession],
  )

  const signOut = useCallback(async () => {
    sessionRevisionRef.current += 1
    let accessToken = stateRef.current.accessToken
    let refreshToken = refreshTokenRef.current ?? readStoredRefreshToken()

    try {
      if (
        refreshToken &&
        (!accessToken ||
          !stateRef.current.expiresAt ||
          stateRef.current.expiresAt <= Date.now())
      ) {
        const tokens = await refreshSingleFlight(refreshToken)
        applyTokenPair(tokens)
        accessToken = tokens.access_token
        refreshToken = tokens.refresh_token
      }

      if (accessToken && refreshToken) {
        await logoutAuthSession(accessToken, refreshToken)
      }
    } finally {
      clearSession()
    }
  }, [applyTokenPair, clearSession])

  useEffect(() => {
    let active = true
    const storedRefreshToken = readStoredRefreshToken()
    const sessionRevision = sessionRevisionRef.current

    if (!storedRefreshToken) {
      clearSession()
      return () => {
        active = false
      }
    }

    refreshTokenRef.current = storedRefreshToken

    void refreshSingleFlight(storedRefreshToken)
      .then((tokens) => {
        if (active && sessionRevision === sessionRevisionRef.current) {
          applyTokenPair(tokens)
        }
      })
      .catch((error: unknown) => {
        if (active && sessionRevision === sessionRevisionRef.current) {
          handleRefreshFailure(error)
        }
      })

    return () => {
      active = false
    }
  }, [applyTokenPair, clearSession, handleRefreshFailure])

  useEffect(() => {
    if (state.status !== 'authenticated' || !state.expiresAt) {
      return
    }

    const delay = Math.max(0, state.expiresAt - Date.now() - REFRESH_EARLY_MS)
    const timer = window.setTimeout(() => {
      void refreshSession().catch(() => undefined)
    }, delay)

    return () => window.clearTimeout(timer)
  }, [refreshSession, state.expiresAt, state.status])

  useEffect(() => {
    const refreshWhenVisible = () => {
      const currentState = stateRef.current

      if (
        document.visibilityState === 'visible' &&
        currentState.status === 'authenticated' &&
        currentState.expiresAt !== null &&
        currentState.expiresAt - Date.now() <= REFRESH_EARLY_MS
      ) {
        void refreshSession().catch(() => undefined)
      }
    }

    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () =>
      document.removeEventListener('visibilitychange', refreshWhenVisible)
  }, [refreshSession])

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signIn,
      refreshSession,
      signOut,
      clearLocalSession: clearSession,
    }),
    [clearSession, refreshSession, signIn, signOut, state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
