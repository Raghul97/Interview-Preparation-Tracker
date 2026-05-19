import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const NAV_ITEMS = [
  { path: '/',       label: 'Dashboard',  dotClass: 'dashboard' },
  { path: '/phases', label: 'Sections',   dotClass: 'phases' },
  { path: '/graph',  label: 'Roadmap',    dotClass: 'graph' },
]

export default function Sidebar() {
  const location = useLocation()
  const { user, logout } = useAuth()

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1>Let's Level Up</h1>
        <p>Prep Tracker</p>
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ path, label, dotClass }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className={`nav-dot ${dotClass}`} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        {user && (
          <>
            <span className="sidebar-user">{user.displayName || user.email}</span>
            <button className="logout-btn" onClick={logout}>Sign out</button>
          </>
        )}
      </div>
    </aside>
  )
}
