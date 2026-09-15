import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import type { AuthRole } from './auth.types'

interface RequireRoleProps {
  children: ReactNode
  role: AuthRole
}

function RequireRole({ children, role }: RequireRoleProps) {
  const { status, user, sessionError } = useAuth()
  const location = useLocation()
  const loginPath = role === 'admin' ? '/representative' : '/client'

  if (status === 'initializing') {
    return (
      <main className="auth-route-status" aria-live="polite">
        <p>Restauration de la session…</p>
      </main>
    )
  }

  if (status === 'unavailable') {
    return (
      <main className="auth-route-status" role="alert">
        <div>
          <p>{sessionError ?? 'La session est momentanément indisponible.'}</p>
          <Link to={loginPath}>Se reconnecter</Link>
        </div>
      </main>
    )
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }

  if (user.role !== role) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/client/collection'}
        replace
      />
    )
  }

  return children
}

export default RequireRole
