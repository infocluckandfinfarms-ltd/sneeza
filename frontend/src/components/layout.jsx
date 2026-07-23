import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Package, ShoppingCart, Truck, Users, Building2,
  BarChart3, FolderTree, LogOut, ShieldCheck, DatabaseBackup,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pos', label: 'Point of Sale', icon: ShoppingCart },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/purchases', label: 'Purchases', icon: Truck },
  { to: '/sales', label: 'Sales History', icon: ShoppingCart },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/suppliers', label: 'Suppliers', icon: Building2 },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
]

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/pos': 'Point of Sale',
  '/products': 'Product Management',
  '/categories': 'Categories',
  '/purchases': 'Purchase Management',
  '/sales': 'Sales History',
  '/customers': 'Customer Management',
  '/suppliers': 'Supplier Management',
  '/reports': 'Reports',
  '/users': 'User Management',
  '/backup': 'Backup & Restore',
}

export default function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          Supermarket POS
          <small>Inventory &amp; Point of Sale</small>
        </div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}
            >
              <Icon size={16} /> {label}
            </NavLink>
          ))}
          {isAdmin && (
            <>
              <NavLink to="/users" className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}>
                <ShieldCheck size={16} /> Users &amp; Roles
              </NavLink>
              <NavLink to="/backup" className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}>
                <DatabaseBackup size={16} /> Backup &amp; Restore
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-footer">v1.0.0 &middot; Desktop Edition</div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <h1>{PAGE_TITLES[location.pathname] || 'Supermarket POS'}</h1>
          <div className="topbar-user">
            <span>{user?.full_name}</span>
            <span className="role-badge">{user?.role}</span>
            <button className="btn-logout" onClick={handleLogout}>
              <LogOut size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Log out
            </button>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  )
}
