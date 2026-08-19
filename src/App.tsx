import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import PortalChooserPage from './pages/PortalChooserPage'
import RegisterPage from './pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<PortalChooserPage />} />
      <Route path="/client" element={<LoginPage key="client" portal="client" />} />
      <Route path="/client/register" element={<RegisterPage />} />
      <Route path="/representative" element={<LoginPage key="representative" portal="representative" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
