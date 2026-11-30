import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  ClipboardList,
  BarChart3,
  UserRound,
  Settings,
  GraduationCap,
  X
} from 'lucide-react'

const menuItems = [
  {
    title: 'Overview',
    path: '/dashboard',
    icon: LayoutDashboard
  },
  {
    title: 'My Schedule',
    path: '/dashboard/schedule',
    icon: CalendarDays
  },
  {
    title: 'Subjects',
    path: '/dashboard/subjects',
    icon: BookOpen
  },
  {
    title: 'My Tasks',
    path: '/dashboard/tasks',
    icon: ClipboardList
  },
  {
    title: 'Analytics',
    path: '/dashboard/analytics',
    icon: BarChart3
  }
]

const DashboardSidebar = ({ isOpen, closeSidebar }) => {
  return (
    <>
      {isOpen && (
        <div className='dashboard-sidebar-overlay' onClick={closeSidebar} />
      )}

      <aside className={`dashboard-sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Logo */}
        <div className='dashboard-sidebar-top'>
          <div className='navbar-brand study-logo'>
            {' '}
            <span className='logo-icon'>
              <GraduationCap size={27} />
            </span>
            <span>
              Study<span className='gradient-text'>Flow</span>
            </span>
          </div>

          <button
            className='sidebar-close-btn'
            onClick={closeSidebar}
            aria-label='Close sidebar'
          >
            <X size={21} />
          </button>
        </div>

        {/* Main Menu */}
        <div className='sidebar-section-label'>MAIN MENU</div>

        <nav className='dashboard-sidebar-menu'>
          {menuItems.map(item => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/dashboard'}
                className={({ isActive }) =>
                  `dashboard-menu-link ${isActive ? 'active' : ''}`
                }
                onClick={closeSidebar}
              >
                <Icon size={19} />
                <span>{item.title}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Preferences */}
        <div className='sidebar-section-label sidebar-tools-label'>
          PREFERENCES
        </div>

        <nav className='dashboard-sidebar-menu'>
          <NavLink
            to='/dashboard/profile'
            className={({ isActive }) =>
              `dashboard-menu-link ${isActive ? 'active' : ''}`
            }
            onClick={closeSidebar}
          >
            <UserRound size={19} />
            <span>My Profile</span>
          </NavLink>

          <NavLink
            to='/dashboard/settings'
            className={({ isActive }) =>
              `dashboard-menu-link ${isActive ? 'active' : ''}`
            }
            onClick={closeSidebar}
          >
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>
        </nav>
      </aside>
    </>
  )
}

export default DashboardSidebar
