import {
  ChevronDown,
  LayoutDashboard,
  Settings,
  ShoppingBag,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'

interface AdminSidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface NavigationItem {
  label: string
  icon: LucideIcon
  active?: boolean
}

const overviewItems: NavigationItem[] = [
  { label: 'Vue d’ensemble', icon: LayoutDashboard },
]

const managementItems: NavigationItem[] = [
  { label: 'Clients', icon: UsersRound, active: true },
  { label: 'Commandes', icon: ShoppingBag },
]

function NavigationButton({ item }: { item: NavigationItem }) {
  const Icon = item.icon

  return (
    <button
      className={`admin-sidebar__link ${item.active ? 'admin-sidebar__link--active' : ''}`}
      type="button"
      aria-current={item.active ? 'page' : undefined}
      aria-disabled={item.active ? undefined : true}
      title={item.active ? undefined : 'Cette navigation sera disponible prochainement'}
    >
      <Icon aria-hidden="true" />
      <span>{item.label}</span>
    </button>
  )
}

function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  return (
    <aside
      id="admin-sidebar"
      className={`admin-sidebar ${isOpen ? 'admin-sidebar--open' : ''}`}
      data-open={isOpen}
      aria-label="Navigation d’administration"
    >
      <button
        className="admin-sidebar__close"
        type="button"
        aria-label="Fermer la navigation d’administration"
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </button>

      <div className="admin-sidebar__brand">
        <div className="admin-sidebar__brand-copy">
          <img src="/medusa-logo.png" alt="Médusa" />
          <small>ADMIN</small>
        </div>
      </div>

      <nav className="admin-sidebar__nav" aria-label="Navigation principale">
        {overviewItems.map((item) => <NavigationButton key={item.label} item={item} />)}

        <p className="admin-sidebar__section-label">Gestion</p>
        {managementItems.map((item) => <NavigationButton key={item.label} item={item} />)}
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
          className="admin-sidebar__profile"
          type="button"
          aria-disabled="true"
          title="Le menu du profil sera disponible prochainement"
        >
          <span className="admin-sidebar__profile-avatar" aria-hidden="true">A</span>
          <span className="admin-sidebar__profile-copy">
            <strong>Admin</strong>
            <small>Administrateur</small>
          </span>
          <ChevronDown aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}

export default AdminSidebar
