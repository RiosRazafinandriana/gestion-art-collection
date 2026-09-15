import type { ReactNode } from 'react'
import BusinessLayout from '../business/BusinessLayout'
import ClientSidebar from './ClientSidebar'

function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <BusinessLayout
      sidebarId="client-sidebar"
      navigationOwner="du client"
      Sidebar={ClientSidebar}
      className="client-shell"
    >
      {children}
    </BusinessLayout>
  )
}

export default ClientLayout
