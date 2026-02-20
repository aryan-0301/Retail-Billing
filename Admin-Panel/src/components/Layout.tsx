import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FiCreditCard, FiFileText, FiDownload, FiLogOut, FiMenu, FiX, FiChevronLeft, FiChevronRight, FiHome } from 'react-icons/fi'
import { useState, useEffect, useMemo } from 'react'
import './Layout.css'

const PAGE_TITLES: Record<string, string> = {
  '/': 'Loan Requests – Retail Billing Admin',
  '/loan-requests': 'Loan Requests – Retail Billing Admin',
  '/transactions': 'Transactions – Retail Billing Admin',
  '/csv-history': 'Exports – Retail Billing Admin',
  '/exports': 'Exports – Retail Billing Admin',
}

type BreadcrumbItem = { label: string; path: string | null }

function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const base = { label: 'Admin', path: '/' as string | null }
  if (pathname === '/' || pathname === '/loan-requests') {
    return [base, { label: 'Loan Requests', path: null }]
  }
  if (pathname === '/transactions') {
    return [base, { label: 'Transactions', path: null }]
  }
  if (pathname === '/csv-history' || pathname === '/exports') {
    return [base, { label: 'Exports', path: null }]
  }
  return [base, { label: 'Page', path: null }]
}

const Layout = () => {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    // Get saved state from localStorage
    const saved = localStorage.getItem('sidebarCollapsed')
    return saved ? JSON.parse(saved) : false
  })

  useEffect(() => {
    const title = PAGE_TITLES[location.pathname] ?? 'Retail Billing Admin'
    document.title = title
  }, [location.pathname])

  useEffect(() => {
    // Save collapsed state to localStorage
    localStorage.setItem('sidebarCollapsed', JSON.stringify(sidebarCollapsed))
  }, [sidebarCollapsed])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { to: '/loan-requests', icon: FiCreditCard, label: 'Loan Requests' },
    { to: '/transactions', icon: FiFileText, label: 'Transactions' },
    { to: '/exports', icon: FiDownload, label: 'Exports' },
  ]

  const breadcrumbs = useMemo(() => getBreadcrumbs(location.pathname), [location.pathname])

  return (
    <>
      <header className="mobile-header">
        <button
          className="menu-toggle"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>
        <div className="header-logo">
          <img src="/Retail_Billing.jpg" alt="Retail Billing" className="header-logo-image" />
          <span>Admin Panel</span>
        </div>
      </header>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div
        className="layout"
        onTouchStart={(e) => {
          if (sidebarOpen) {
            const touch = e.touches[0];
            (window as any).sidebarStartX = touch.clientX;
          }
        }}
        onTouchMove={(e) => {
          if (sidebarOpen && (window as any).sidebarStartX) {
            const touch = e.touches[0];
            const diff = (window as any).sidebarStartX - touch.clientX;
            if (diff > 50) { // Swiped left
              setSidebarOpen(false);
              (window as any).sidebarStartX = null;
            }
          }
        }}
      >
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
          <div className="sidebar-header">
            <div className="logo">
              <img src="/Retail_Billing.jpg" alt="Retail Billing" className="logo-image" />
              <div className="logo-text">
                <span className="logo-title">Retail Billing</span>
                <span className="logo-subtitle">Admin Panel</span>
              </div>
            </div>
            <button
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <FiChevronRight size={20} /> : <FiChevronLeft size={20} />}
            </button>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
                onClick={() => setSidebarOpen(false)}
                title={sidebarCollapsed ? item.label : ''}
              >
                <span className="nav-icon-wrapper">
                  <item.icon size={20} />
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button
              className="logout-btn"
              onClick={handleLogout}
              title={sidebarCollapsed ? 'Logout' : ''}
            >
              <span className="nav-icon-wrapper">
                <FiLogOut size={20} />
              </span>
              <span>Logout</span>
            </button>
          </div>
        </aside>

        <main className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <ol className="breadcrumb-list">
              {breadcrumbs.map((item, i) => (
                <li key={i} className="breadcrumb-item">
                  {item.path ? (
                    <Link to={item.path} className="breadcrumb-link">
                      {i === 0 && <FiHome size={14} />}
                      {item.label}
                    </Link>
                  ) : (
                    <span className="breadcrumb-current" aria-current="page">{item.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <Outlet />
        </main>
      </div>
    </>
  )
}

export default Layout
