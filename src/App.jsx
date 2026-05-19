import { HashRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import PhasesPage from './pages/PhasesPage'
import LoginPage from './pages/LoginPage'

function AppContent() {
  const { user, logout } = useAuth()

  if (user === undefined) {
    return <div className="loading-screen"><span className="loading-dot" /></div>
  }

  if (!user) return <LoginPage />

  return (
    <HashRouter>
      <div className="app">
        <div className="mobile-topbar">
          <span className="mobile-topbar-title">Let's Level Up</span>
          <button className="mobile-logout-btn" onClick={logout}>Sign out</button>
        </div>
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/phases" element={<PhasesPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
