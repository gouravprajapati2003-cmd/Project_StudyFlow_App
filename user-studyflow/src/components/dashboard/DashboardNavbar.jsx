import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'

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
  Check,
  CheckCheck,
  ClipboardList,
  CalendarDays,
  ArrowUpRight,
  Clock3
} from 'lucide-react'

import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'

import {
  fetchGeneratedNotifications,
  readNotificationState,
  saveNotificationState as saveNotificationStateToStorage
} from '../../utils/notificationUtils'

import '../../styles/NotificationDropdown.css'

const DashboardNavbar = ({ openSidebar }) => {
  const navigate = useNavigate()

  const { theme, changeTheme } = useTheme()
  const { user, logout } = useAuth()

  const [openDropdown, setOpenDropdown] = useState(null)
  const [notifications, setNotifications] = useState([])

  const [notificationState, setNotificationState] = useState(() =>
    readNotificationState()
  )

  const themeRef = useRef(null)
  const profileRef = useRef(null)
  const notificationRef = useRef(null)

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

  const unreadCount = notifications.filter(item => !item.isRead).length

  const recentNotifications = [...notifications]
    .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`))
    .slice(0, 4)

  // =========================================
  // FETCH NOTIFICATIONS FROM BACKEND APIs
  // =========================================

  const refreshNotifications = useCallback(async () => {
    try {
      const state = readNotificationState()

      setNotificationState(state)

      const generated = await fetchGeneratedNotifications()

      const latestState = readNotificationState()

      const visible = generated
        .filter(item => !latestState.deletedIds.includes(item.id))
        .map(item => ({
          ...item,
          isRead: latestState.readIds.includes(item.id)
        }))

      setNotificationState(latestState)
      setNotifications(visible)
    } catch (error) {
      console.error('Navbar notifications error:', error)
    }
  }, [])

  // =========================================
  // NOTIFICATION EVENT LISTENERS
  // =========================================

  useEffect(() => {
    refreshNotifications()

    const handleRefresh = () => {
      refreshNotifications()
    }

    window.addEventListener('focus', handleRefresh)
    window.addEventListener('storage', handleRefresh)

    window.addEventListener('studyflow-notifications-updated', handleRefresh)

    window.addEventListener('studyflow:refresh-notifications', handleRefresh)

    window.addEventListener(
      'studyflow:notification-state-updated',
      handleRefresh
    )

    return () => {
      window.removeEventListener('focus', handleRefresh)
      window.removeEventListener('storage', handleRefresh)

      window.removeEventListener(
        'studyflow-notifications-updated',
        handleRefresh
      )

      window.removeEventListener(
        'studyflow:refresh-notifications',
        handleRefresh
      )

      window.removeEventListener(
        'studyflow:notification-state-updated',
        handleRefresh
      )
    }
  }, [refreshNotifications])

  // =========================================
  // CLOSE DROPDOWN ON OUTSIDE CLICK
  // =========================================

  useEffect(() => {
    const handleOutsideClick = event => {
      if (
        !themeRef.current?.contains(event.target) &&
        !profileRef.current?.contains(event.target) &&
        !notificationRef.current?.contains(event.target)
      ) {
        setOpenDropdown(null)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  // =========================================
  // DROPDOWN HANDLER
  // =========================================

  const toggleDropdown = name => {
    if (name === 'notifications') {
      refreshNotifications()
    }

    setOpenDropdown(current => (current === name ? null : name))
  }

  // =========================================
  // THEME HANDLER
  // =========================================

  const handleThemeChange = selectedTheme => {
    changeTheme(selectedTheme)
    setOpenDropdown(null)
  }

  // =========================================
  // SAVE NOTIFICATION STATE
  // =========================================

  const saveNotificationState = nextState => {
    saveNotificationStateToStorage(nextState)

    setNotificationState(nextState)

    // Update existing UI immediately
    setNotifications(previous =>
      previous
        .filter(item => !nextState.deletedIds.includes(item.id))
        .map(item => ({
          ...item,
          isRead: nextState.readIds.includes(item.id)
        }))
    )

    // Notify other components
    window.dispatchEvent(new Event('studyflow-notifications-updated'))

    window.dispatchEvent(new Event('studyflow:notification-state-updated'))
  }

  // =========================================
  // MARK SINGLE NOTIFICATION AS READ
  // =========================================

  const markNotificationRead = id => {
    const currentState = readNotificationState()

    const nextState = {
      ...currentState,
      readIds: [...new Set([...currentState.readIds, id])]
    }

    saveNotificationState(nextState)
  }

  // =========================================
  // MARK ALL NOTIFICATIONS AS READ
  // =========================================

  const markAllNotificationsRead = () => {
    const currentState = readNotificationState()

    const nextState = {
      ...currentState,
      readIds: [
        ...new Set([
          ...currentState.readIds,
          ...notifications.map(item => item.id)
        ])
      ]
    }

    saveNotificationState(nextState)
  }

  // =========================================
  // NOTIFICATION CLICK
  // =========================================

  const handleNotificationClick = item => {
    if (!item.isRead) {
      markNotificationRead(item.id)
    }

    setOpenDropdown(null)

    navigate('/dashboard/notifications')
  }

  // =========================================
  // VIEW ALL NOTIFICATIONS
  // =========================================

  const handleViewAll = () => {
    setOpenDropdown(null)
    navigate('/dashboard/notifications')
  }

  // =========================================
  // LOGOUT
  // =========================================

  const handleLogout = () => {
    logout()

    sessionStorage.clear()

    setOpenDropdown(null)

    navigate('/login', { replace: true })
  }

  // =========================================
  // REUSABLE PROFILE AVATAR
  // =========================================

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

  // =========================================
  // NOTIFICATION ICON
  // =========================================

  const getNotificationIcon = type => {
    if (type === 'task') return ClipboardList
    if (type === 'schedule') return CalendarDays

    return Sun
  }

  return (
    <header className='dashboard-navbar'>
      {/* LEFT SECTION */}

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

      {/* RIGHT SECTION */}

      <div className='dashboard-navbar-right'>
        {/* THEME DROPDOWN */}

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

        {/* NOTIFICATIONS DROPDOWN */}

        <div
          className='dashboard-dropdown-wrapper notification-dropdown-wrapper'
          ref={notificationRef}
        >
          <button
            className={`dashboard-icon-btn dashboard-notification-btn ${
              openDropdown === 'notifications' ? 'dropdown-active' : ''
            }`}
            onClick={() => toggleDropdown('notifications')}
            aria-label={`Notifications${
              unreadCount ? `, ${unreadCount} unread` : ''
            }`}
            aria-expanded={openDropdown === 'notifications'}
            title='Notifications'
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className='notification-count-badge'>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {openDropdown === 'notifications' && (
              <motion.div
                className='dashboard-notification-dropdown'
                initial={{
                  opacity: 0,
                  y: 12,
                  scale: 0.97
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1
                }}
                exit={{
                  opacity: 0,
                  y: 8,
                  scale: 0.97
                }}
                transition={{ duration: 0.18 }}
              >
                {/* DROPDOWN HEADER */}

                <div className='notification-dropdown-header'>
                  <div>
                    <h3>Notifications</h3>

                    <p>
                      {unreadCount
                        ? `${unreadCount} unread notification${
                            unreadCount === 1 ? '' : 's'
                          }`
                        : 'You are all caught up'}
                    </p>
                  </div>

                  <div className='notification-dropdown-header-icon'>
                    <Bell size={19} />
                  </div>
                </div>

                {/* MARK ALL AS READ */}

                {unreadCount > 0 && (
                  <button
                    className='notification-mark-all'
                    onClick={markAllNotificationsRead}
                  >
                    <CheckCheck size={15} />
                    Mark all as read
                  </button>
                )}

                {/* NOTIFICATION LIST */}

                <div className='notification-dropdown-list'>
                  {recentNotifications.length > 0 ? (
                    recentNotifications.map(item => {
                      const Icon = getNotificationIcon(item.type)

                      return (
                        <button
                          key={item.id}
                          className={`notification-dropdown-item ${
                            item.isRead ? 'read' : 'unread'
                          }`}
                          onClick={() => handleNotificationClick(item)}
                        >
                          <span
                            className={`notification-dropdown-item-icon ${item.type}`}
                          >
                            <Icon size={18} />
                          </span>

                          <span className='notification-dropdown-item-content'>
                            <span className='notification-dropdown-item-title'>
                              {item.title}

                              {!item.isRead && (
                                <i className='notification-dropdown-unread-dot' />
                              )}
                            </span>

                            <span className='notification-dropdown-item-message'>
                              {item.message}
                            </span>

                            <span className='notification-dropdown-item-meta'>
                              <Clock3 size={12} />
                              {item.detail}
                            </span>
                          </span>
                        </button>
                      )
                    })
                  ) : (
                    <div className='notification-dropdown-empty'>
                      <span>
                        <Bell size={25} />
                      </span>

                      <strong>No notifications yet</strong>

                      <p>
                        Your task deadlines and planned activities will appear
                        here.
                      </p>
                    </div>
                  )}
                </div>

                {/* VIEW ALL */}

                <button
                  className='notification-view-all'
                  onClick={handleViewAll}
                >
                  View all notifications
                  <ArrowUpRight size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* PROFILE DROPDOWN */}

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
              <div className='profile-dropdown-header'>
                <ProfileAvatar size={21} />

                <div>
                  <strong>{userName}</strong>
                  <span>{userEmail}</span>
                </div>
              </div>

              <div className='dashboard-dropdown-divider' />

              <Link
                to='/dashboard/profile'
                className='dashboard-dropdown-item'
                onClick={() => setOpenDropdown(null)}
              >
                <CircleUserRound size={17} />
                <span>My Profile</span>
              </Link>

              <div className='dashboard-dropdown-divider' />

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
