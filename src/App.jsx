import { HashRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import PhasesPage from './pages/PhasesPage'
import GraphPage from './pages/GraphPage'
import LoginPage from './pages/LoginPage'

function AppContent() {
  const { user } = useAuth()

  if (user === undefined) {
    return <div className="loading-screen"><span className="loading-dot" /></div>
  }

  if (!user) return <LoginPage />

  return (
    <HashRouter>
      <div className="app">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/phases" element={<PhasesPage />} />
            <Route path="/graph" element={<GraphPage />} />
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
