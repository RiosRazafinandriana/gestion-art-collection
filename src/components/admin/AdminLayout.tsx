import type { ReactNode } from 'react'
import BusinessLayout from '../business/BusinessLayout'
import AdminSidebar from './AdminSidebar'

interface AdminLayoutProps {
  children: ReactNode
}

function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <BusinessLayout
      sidebarId="admin-sidebar"
      navigationOwner="du représentant"
      Sidebar={AdminSidebar}
    >
      {children}
    </BusinessLayout>
  )
}

export default AdminLayout
