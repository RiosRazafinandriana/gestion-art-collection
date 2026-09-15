import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Settings,
  ShoppingBag,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'

interface AdminSidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface NavigationItem {
  label: string
  icon: LucideIcon
  to?: string
}

const overviewItems: NavigationItem[] = [
  { label: 'Vue d’ensemble', icon: LayoutDashboard },
]

const managementItems: NavigationItem[] = [
  { label: 'Clients', icon: UsersRound, to: '/admin/dashboard' },
  { label: 'Commandes', icon: ShoppingBag, to: '/admin/orders' },
]

function NavigationItemLink({ item, onNavigate }: { item: NavigationItem; onNavigate: () => void }) {
  const Icon = item.icon

  if (item.to) {
    return (
      <NavLink
        className={({ isActive }) => `admin-sidebar__link ${isActive ? 'admin-sidebar__link--active' : ''}`}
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
      title="Cette navigation sera disponible prochainement"
    >
      <Icon aria-hidden="true" />
      <span>{item.label}</span>
    </button>
  )
}

function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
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
      // signOut always clears the local session, including when revocation fails.
    } finally {
      navigate('/representative', { replace: true })
    }
  }

  return (
    <aside
      id="admin-sidebar"
      className={`admin-sidebar ${isOpen ? 'admin-sidebar--open' : ''}`}
      data-open={isOpen}
      aria-label="Navigation du représentant"
    >
      <button
        className="admin-sidebar__close"
        type="button"
        aria-label="Fermer la navigation du représentant"
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </button>

      <div className="admin-sidebar__brand">
        <div className="admin-sidebar__brand-copy">
          <img src="/medusa-logo.png" alt="Médusa" />
          <small>Représentant</small>
        </div>
      </div>

      <nav className="admin-sidebar__nav" aria-label="Navigation principale">
        {overviewItems.map((item) => (
          <NavigationItemLink key={item.label} item={item} onNavigate={onClose} />
        ))}

        <p className="admin-sidebar__section-label">Gestion</p>
        {managementItems.map((item) => (
          <NavigationItemLink key={item.label} item={item} onNavigate={onClose} />
        ))}
      </nav>

      <div className="admin-sidebar__footer">
        <div className="admin-sidebar__footer-rule" aria-hidden="true" />
        <button
          className="admin-sidebar__link admin-sidebar__settings"
          type="button"
          aria-disabled="true"
          title="Cette navigation sera disponible prochainement"
        >
          <Settings aria-hidden="true" />
          <span>Paramètres</span>
        </button>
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
        <div className="admin-sidebar__footer-rule" aria-hidden="true" />
        <button
          className="admin-sidebar__profile"
          type="button"
          aria-disabled="true"
          title="Le menu du profil sera disponible prochainement"
        >
          <span className="admin-sidebar__profile-avatar" aria-hidden="true">A</span>
          <span className="admin-sidebar__profile-copy">
            <strong>Représentant</strong>
            <small>Représentant</small>
          </span>
          <ChevronDown aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}

export default AdminSidebar
