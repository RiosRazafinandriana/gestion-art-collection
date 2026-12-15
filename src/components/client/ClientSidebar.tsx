import {
  CircleUserRound,
  LayoutGrid,
  LogOut,
  ShoppingBag,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'

interface ClientSidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface ClientNavigationItem {
  label: string
  icon: LucideIcon
  to?: string
}

const navigationItems: ClientNavigationItem[] = [
  { label: 'Ma collection', icon: LayoutGrid, to: '/client/collection' },
  { label: 'Mes commandes', icon: ShoppingBag, to: '/client/orders' },
]

function ClientNavigationLink({
  item,
  onNavigate,
}: {
  item: ClientNavigationItem
  onNavigate: () => void
}) {
  const Icon = item.icon

  if (item.to) {
    return (
      <NavLink
        className={({ isActive }) =>
          `admin-sidebar__link ${isActive ? 'admin-sidebar__link--active' : ''}`
        }
        to={item.to}
        onClick={onNavigate}
      >
        <Icon aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    )
  }

  return (
    <button
      className="admin-sidebar__link"
      type="button"
      aria-disabled="true"
      title="Cette page sera disponible prochainement"
    >
      <Icon aria-hidden="true" />
      <span>{item.label}</span>
    </button>
  )
}

function ClientSidebar({ isOpen, onClose }: ClientSidebarProps) {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)

  const handleSignOut = async () => {
    if (isSigningOut) {
      return
    }

    setIsSigningOut(true)
    onClose()

    try {
      await signOut()
    } catch {
      // signOut clears the local session even when server-side revocation fails.
    } finally {
      navigate('/client', { replace: true })
    }
  }

  return (
    <aside
      id="client-sidebar"
      className={`admin-sidebar ${isOpen ? 'admin-sidebar--open' : ''}`}
      data-open={isOpen}
      aria-label="Navigation du client"
    >
      <button
        className="admin-sidebar__close"
        type="button"
        aria-label="Fermer la navigation du client"
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </button>

      <div className="admin-sidebar__brand">
        <div className="admin-sidebar__brand-copy">
          <img src="/medusa-logo.png" alt="Médusa" />
          <small>Client</small>
        </div>
      </div>

      <nav className="admin-sidebar__nav" aria-label="Navigation principale">
        {navigationItems.map((item) => (
          <ClientNavigationLink
            key={item.label}
            item={item}
            onNavigate={onClose}
          />
        ))}
      </nav>

      <div className="admin-sidebar__footer">
        <NavLink
          className={({ isActive }) =>
            `admin-sidebar__link admin-sidebar__account ${isActive ? 'admin-sidebar__link--active' : ''}`
          }
          to="/client/account"
          onClick={onClose}
        >
          <CircleUserRound aria-hidden="true" />
          <span>Mon compte</span>
        </NavLink>
        <div className="admin-sidebar__footer-rule" aria-hidden="true" />
        <button
          className="admin-sidebar__link admin-sidebar__logout"
          type="button"
          onClick={() => void handleSignOut()}
          disabled={isSigningOut}
        >
          <LogOut aria-hidden="true" />
          <span>{isSigningOut ? 'Déconnexion…' : 'Se déconnecter'}</span>
        </button>
      </div>
    </aside>
  )
}

export default ClientSidebar
