import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  UserRound,
  Sun,
  Moon,
  Monitor,
  CircleUserRound,
  LogOut,
  Check
} from 'lucide-react'

import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'

const DashboardNavbar = ({ openSidebar }) => {
  const navigate = useNavigate()

  const { theme, changeTheme } = useTheme()
  const { user, logout } = useAuth()

  const [openDropdown, setOpenDropdown] = useState(null)

  const themeRef = useRef(null)
  const profileRef = useRef(null)

  const userName =
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
    localStorage.getItem('userName') ||
    'Student'

  const userEmail =
    user?.email || localStorage.getItem('userEmail') || 'student@example.com'

  const profilePhoto = user?.profilePhoto || null

  const themes = [
    { value: 'light', label: 'Light Mode', icon: Sun },
    { value: 'dark', label: 'Dark Mode', icon: Moon },
    { value: 'system', label: 'System Default', icon: Monitor }
  ]

  const ActiveThemeIcon =
    themes.find(item => item.value === theme)?.icon || Monitor

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = event => {
      if (
        !themeRef.current?.contains(event.target) &&
        !profileRef.current?.contains(event.target)
      ) {
        setOpenDropdown(null)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  const toggleDropdown = name => {
    setOpenDropdown(current => (current === name ? null : name))
  }

  const handleThemeChange = selectedTheme => {
    changeTheme(selectedTheme)
    setOpenDropdown(null)
  }

  // Logout
  const handleLogout = () => {
    logout()
    sessionStorage.clear()
    setOpenDropdown(null)
    navigate('/login', { replace: true })
  }

  // Reusable Profile Avatar
  const ProfileAvatar = ({ size = 20 }) => {
    return (
      <div className='dashboard-user-avatar'>
        {profilePhoto ? (
          <img
            src={profilePhoto}
            alt='User Profile'
            onError={e => {
              e.currentTarget.style.display = 'none'
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '50%'
            }}
          />
        ) : (
          <UserRound size={size} />
        )}
      </div>
    )
  }

  return (
    <header className='dashboard-navbar'>
      {/* Left Section */}
      <div className='dashboard-navbar-left'>
        <button
          className='dashboard-menu-toggle'
          onClick={openSidebar}
          aria-label='Open sidebar'
        >
          <Menu size={22} />
        </button>

        <div className='dashboard-search'>
          <Search size={19} />

          <input
            type='search'
            placeholder='Search anything...'
            aria-label='Search dashboard'
          />
        </div>
      </div>

      {/* Right Section */}
      <div className='dashboard-navbar-right'>
        {/* Theme Dropdown */}
        <div className='dashboard-dropdown-wrapper' ref={themeRef}>
          <button
            className={`dashboard-icon-btn ${
              openDropdown === 'theme' ? 'dropdown-active' : ''
            }`}
            onClick={() => toggleDropdown('theme')}
            aria-label='Change theme'
            aria-expanded={openDropdown === 'theme'}
            title='Change theme'
          >
            <ActiveThemeIcon size={19} />
            <ChevronDown size={14} />
          </button>

          {openDropdown === 'theme' && (
            <div className='dashboard-dropdown theme-dropdown'>
              <div className='dashboard-dropdown-heading'>Appearance</div>

              {themes.map(item => {
                const Icon = item.icon

                return (
                  <button
                    key={item.value}
                    className={`dashboard-dropdown-item ${
                      theme === item.value ? 'selected' : ''
                    }`}
                    onClick={() => handleThemeChange(item.value)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>

                    {theme === item.value && (
                      <Check size={16} className='dropdown-check' />
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button
          className='dashboard-icon-btn dashboard-notification-btn'
          aria-label='Notifications'
          title='Notifications'
        >
          <Bell size={19} />
          <span className='notification-dot' />
        </button>

        {/* Profile Dropdown */}
        <div className='dashboard-dropdown-wrapper' ref={profileRef}>
          <button
            className={`dashboard-profile-trigger ${
              openDropdown === 'profile' ? 'dropdown-active' : ''
            }`}
            onClick={() => toggleDropdown('profile')}
            aria-expanded={openDropdown === 'profile'}
          >
            <ProfileAvatar size={20} />

            <div className='dashboard-user-info'>
              <strong>{userName}</strong>
              <span>{userEmail}</span>
            </div>

            <ChevronDown
              size={16}
              className={`dashboard-user-chevron ${
                openDropdown === 'profile' ? 'rotate-chevron' : ''
              }`}
            />
          </button>

          {openDropdown === 'profile' && (
            <div className='dashboard-dropdown profile-dropdown'>
              {/* Profile Header */}
              <div className='profile-dropdown-header'>
                <ProfileAvatar size={21} />

                <div>
                  <strong>{userName}</strong>
                  <span>{userEmail}</span>
                </div>
              </div>

              <div className='dashboard-dropdown-divider' />

              {/* My Profile */}
              <Link
                to='/dashboard/profile'
                className='dashboard-dropdown-item'
                onClick={() => setOpenDropdown(null)}
              >
                <CircleUserRound size={17} />
                <span>My Profile</span>
              </Link>

              <div className='dashboard-dropdown-divider' />

              {/* Logout */}
              <button
                className='dashboard-dropdown-item logout-dropdown-item'
                onClick={handleLogout}
              >
                <LogOut size={17} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default DashboardNavbar
