import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  ClipboardList,
  BarChart3,
  Settings,
  GraduationCap,
  X,
  Sun,
  Bell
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
    title: 'Daily Routine',
    path: '/dashboard/routine',
    icon: Sun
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
        <div
          className='dashboard-sidebar-overlay'
          onClick={closeSidebar}
          aria-hidden='true'
        />
      )}

      <aside className={`dashboard-sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        {/* FIXED BRAND SECTION */}
        <div className='dashboard-sidebar-top'>
          <div className='navbar-brand study-logo'>
            <span className='logo-icon'>
              <GraduationCap size={27} />
            </span>

            <span>
              Study<span className='gradient-text'>Flow</span>
            </span>
          </div>

          <button
            type='button'
            className='sidebar-close-btn'
            onClick={closeSidebar}
            aria-label='Close sidebar'
          >
            <X size={21} />
          </button>
        </div>

        {/* SCROLLABLE MENU SECTION */}
        <div className='dashboard-sidebar-scroll'>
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

          <div className='sidebar-section-label sidebar-tools-label'>
            PREFERENCES
          </div>

          <nav className='dashboard-sidebar-menu'>
            <NavLink
              to='/dashboard/notifications'
              className={({ isActive }) =>
                `dashboard-menu-link ${isActive ? 'active' : ''}`
              }
              onClick={closeSidebar}
            >
              <Bell size={19} />
              <span>Notifications</span>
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
        </div>
      </aside>
    </>
  )
}

export default DashboardSidebar
