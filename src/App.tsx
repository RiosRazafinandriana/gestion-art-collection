import { Navigate, Route, Routes } from 'react-router-dom'
import RequireRole from './auth/RequireRole'
import { AccountPendingScreen } from './components/auth/AccountPendingScreen'
import AccountPage from './pages/AccountPage'
import AccountDeletionRequestedPage from './pages/AccountDeletionRequestedPage'
import AdminPage from './pages/AdminPage'
import AdminOrdersPage from './pages/AdminOrdersPage'
import ClientCollectionGroupPage from './pages/ClientCollectionGroupPage'
import ClientCollectionInstancePage from './pages/ClientCollectionInstancePage'
import ClientOrdersPage from './pages/ClientOrdersPage'
import ClientPage from './pages/ClientPage'
import CancelAccountDeletionPage from './pages/CancelAccountDeletionPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LoginPage from './pages/LoginPage'
import PortalChooserPage from './pages/PortalChooserPage'
import RegisterPage from './pages/RegisterPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<PortalChooserPage />} />
      <Route
        path="/client"
        element={<LoginPage key="client" portal="client" />}
      />
      <Route path="/client/register" element={<RegisterPage />} />
      <Route
        path="/client/forgot-password"
        element={<ForgotPasswordPage portal="client" />}
      />
      <Route
        path="/client/cancel-account-deletion"
        element={<CancelAccountDeletionPage portal="client" />}
      />
      <Route
        path="/client/account-deletion-requested"
        element={<AccountDeletionRequestedPage portal="client" />}
      />
      <Route
        path="/representative"
        element={<LoginPage key="representative" portal="representative" />}
      />
      <Route
        path="/representative/forgot-password"
        element={<ForgotPasswordPage portal="representative" />}
      />
      <Route
        path="/representative/cancel-account-deletion"
        element={<CancelAccountDeletionPage portal="representative" />}
      />
      <Route
        path="/representative/account-deletion-requested"
        element={<AccountDeletionRequestedPage portal="representative" />}
      />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/client/collection"
        element={
          <RequireRole role="client">
            <ClientPage />
          </RequireRole>
        }
      />
      <Route
        path="/client/collection/:productId"
        element={
          <RequireRole role="client">
            <ClientCollectionGroupPage />
          </RequireRole>
        }
      />
      <Route
        path="/client/collection/:productId/:instanceId"
        element={
          <RequireRole role="client">
            <ClientCollectionInstancePage />
          </RequireRole>
        }
      />
      <Route
        path="/client/orders"
        element={
          <RequireRole role="client">
            <ClientOrdersPage />
          </RequireRole>
        }
      />
      <Route
        path="/client/account"
        element={
          <RequireRole role="client">
            <AccountPage role="client" />
          </RequireRole>
        }
      />
      <Route
        path="/client/dashboard"
        element={<Navigate to="/client/collection" replace />}
      />
      <Route
        path="/admin/dashboard"
        element={
          <RequireRole role="admin">
            <AdminPage />
          </RequireRole>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <RequireRole role="admin">
            <AdminOrdersPage />
          </RequireRole>
        }
      />
      <Route
        path="/admin/account"
        element={
          <RequireRole role="admin">
            <AccountPage role="admin" />
          </RequireRole>
        }
      />
      <Route path="/pending" element={<AccountPendingScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
