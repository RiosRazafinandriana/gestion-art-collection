import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { Menu } from 'lucide-react'

export interface BusinessSidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface BusinessLayoutProps {
  children: ReactNode
  sidebarId: string
  navigationOwner: string
  Sidebar: ComponentType<BusinessSidebarProps>
  className?: string
}

function BusinessLayout({
  children,
  sidebarId,
  navigationOwner,
  Sidebar,
  className = '',
}: BusinessLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  useEffect(() => {
    if (!isSidebarOpen) {
      return
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSidebarOpen(false)
      }
    }

    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isSidebarOpen])

  const closeSidebar = () => setIsSidebarOpen(false)

  return (
    <div
      className={`admin-shell ${className} ${isSidebarOpen ? 'admin-shell--sidebar-open' : ''}`.trim()}
    >
      <button
        className="admin-sidebar-toggle"
        type="button"
        aria-label={`Ouvrir la navigation ${navigationOwner}`}
        aria-controls={sidebarId}
        aria-expanded={isSidebarOpen}
        onClick={() => setIsSidebarOpen(true)}
      >
        <Menu aria-hidden="true" />
      </button>

      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      <button
        className="admin-sidebar-backdrop"
        type="button"
        data-open={isSidebarOpen}
        aria-label={`Fermer la navigation ${navigationOwner}`}
        aria-hidden={!isSidebarOpen}
        tabIndex={isSidebarOpen ? 0 : -1}
        onClick={closeSidebar}
      />

      <main className="admin-main">{children}</main>
    </div>
  )
}

export default BusinessLayout
