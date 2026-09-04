import { useAuth } from '../auth/AuthContext'
import AdminLayout from '../components/admin/AdminLayout'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AllOrdersPanel from '../components/admin/AllOrdersPanel'

function AdminOrdersPage() {
  const { accessToken } = useAuth()

  return (
    <AdminLayout>
      <div className="admin-page" aria-labelledby="admin-orders-title">
        <AdminPageHeader
          title="Commandes"
          subtitle="Consultez et gérez les commandes de vos clients."
          titleId="admin-orders-title"
        />
        <AllOrdersPanel accessToken={accessToken} />
      </div>
    </AdminLayout>
  )
}

export default AdminOrdersPage
