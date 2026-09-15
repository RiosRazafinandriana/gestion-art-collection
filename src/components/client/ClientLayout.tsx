import { useEffect, useState, type ReactNode } from 'react'
import { Menu } from 'lucide-react'
import ClientSidebar from './ClientSidebar'

function ClientLayout({ children }: { children: ReactNode }) {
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

  return (
    <div className={`admin-shell client-shell ${isSidebarOpen ? 'admin-shell--sidebar-open' : ''}`}>
      <button
        className="admin-sidebar-toggle"
        type="button"
        aria-label="Ouvrir la navigation du client"
        aria-controls="client-sidebar"
        aria-expanded={isSidebarOpen}
        onClick={() => setIsSidebarOpen(true)}
      >
        <Menu aria-hidden="true" />
      </button>

      <ClientSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <button
        className="admin-sidebar-backdrop"
        type="button"
        data-open={isSidebarOpen}
        aria-label="Fermer la navigation du client"
        aria-hidden={!isSidebarOpen}
        tabIndex={isSidebarOpen ? 0 : -1}
        onClick={() => setIsSidebarOpen(false)}
      />

      <main className="admin-main">{children}</main>
    </div>
  )
}

export default ClientLayout
