import { useEffect, useRef, useState } from 'react'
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
import '../../styles/NotificationDropdown.css'

const TASKS_KEY = 'studyflow_tasks'
const SCHEDULE_KEY = 'studyflow_personal_schedule'
const ROUTINE_KEY = 'studyflow_daily_routine'
const STATE_KEY = 'studyflow_notification_state'

const readArray = key => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

const readNotificationState = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STATE_KEY) || '{}')

    return {
      readIds: Array.isArray(value.readIds) ? value.readIds : [],
      deletedIds: Array.isArray(value.deletedIds) ? value.deletedIds : []
    }
  } catch {
    return { readIds: [], deletedIds: [] }
  }
}

const getLocalDate = date => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatNotificationDate = value => {
  if (!value) return ''

  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  })
}

const formatNotificationTime = value => {
  if (!value) return ''

  const [hours, minutes] = value.split(':').map(Number)
  const date = new Date()

  date.setHours(hours || 0, minutes || 0, 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit'
  })
}

// Same notification generation rules as Notifications.jsx
const getGeneratedNotifications = () => {
  const tasks = readArray(TASKS_KEY)
  const schedule = readArray(SCHEDULE_KEY)
  const routines = readArray(ROUTINE_KEY)

  const items = []
  const today = new Date()
  const todayKey = getLocalDate(today)
  const weekday = today.getDay()

  tasks.forEach(task => {
    if (task.status === 'Completed' || !task.dueDate) return

    const daysAway = Math.round(
      (new Date(`${task.dueDate}T00:00:00`) -
        new Date(`${todayKey}T00:00:00`)) /
        86400000
    )

    if (daysAway > 3) return

    items.push({
      id: `task-${task.id}`,
      type: 'task',
      title:
        daysAway < 0
          ? 'Task is overdue'
          : daysAway === 0
          ? 'Task due today'
          : 'Task deadline coming up',
      message: `${task.title} · ${task.subject || 'Personal task'}`,
      detail: `Due ${formatNotificationDate(task.dueDate)}${
        task.priority ? ` · ${task.priority} priority` : ''
      }`,
      date: task.dueDate,
      time: '09:00',
      source: 'My Tasks'
    })
  })

  schedule.forEach(activity => {
    const date = activity.date || activity.activityDate || activity.startDate

    const repeat = String(activity.repeat || 'Never').toLowerCase()

    const days =
      activity.days || activity.repeatDays || activity.selectedDays || []

    const happensToday =
      date === todayKey ||
      repeat === 'daily' ||
      (repeat === 'weekly' &&
        days.some(
          day =>
            Number(day) === weekday ||
            String(day).toLowerCase().slice(0, 3) ===
              ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][weekday]
        ))

    if (!happensToday) return

    const startTime =
      activity.startTime || activity.start || activity.from || ''

    const title =
      activity.title || activity.activity || activity.name || 'Study session'

    const completed =
      activity.completed === true ||
      (Array.isArray(activity.completedDates) &&
        activity.completedDates.includes(todayKey))

    if (completed) return

    items.push({
      id: `schedule-${activity.id}`,
      type: 'schedule',
      title: 'Scheduled activity',
      message: title,
      detail: `${activity.subject ? `${activity.subject} · ` : ''}${
        formatNotificationTime(startTime) || 'Today'
      }`,
      date: todayKey,
      time: startTime || '23:59',
      source: 'My Schedule'
    })
  })

  routines.forEach(routine => {
    const days = routine.days || []

    if (days.length && !days.some(day => Number(day) === weekday)) {
      return
    }

    if (routine.completedDates?.includes?.(todayKey)) return

    items.push({
      id: `routine-${routine.id}`,
      type: 'routine',
      title: 'Daily routine reminder',
      message: routine.title || 'Routine activity',
      detail: `${routine.category || 'Personal'} · ${formatNotificationTime(
        routine.startTime
      )}`,
      date: todayKey,
      time: routine.startTime || '23:59',
      source: 'Daily Routine'
    })
  })

  return items.sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  )
}

const DashboardNavbar = ({ openSidebar }) => {
  const navigate = useNavigate()

  const { theme, changeTheme } = useTheme()
  const { user, logout } = useAuth()

  const [openDropdown, setOpenDropdown] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [notificationState, setNotificationState] = useState(
    readNotificationState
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

  // Refresh notifications from localStorage
  const refreshNotifications = () => {
    const state = readNotificationState()

    const generated = getGeneratedNotifications()

    const visible = generated
      .filter(item => !state.deletedIds.includes(item.id))
      .map(item => ({
        ...item,
        isRead: state.readIds.includes(item.id)
      }))

    setNotificationState(state)
    setNotifications(visible)
  }

  useEffect(() => {
    refreshNotifications()

    const refresh = () => refreshNotifications()

    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('studyflow-notifications-updated', refresh)

    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('studyflow-notifications-updated', refresh)
    }
  }, [])

  // Close dropdown when clicking outside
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

  const toggleDropdown = name => {
    if (name === 'notifications') {
      refreshNotifications()
    }

    setOpenDropdown(current => (current === name ? null : name))
  }

  const handleThemeChange = selectedTheme => {
    changeTheme(selectedTheme)
    setOpenDropdown(null)
  }

  // Save notification state and update the UI
  const saveNotificationState = nextState => {
    localStorage.setItem(STATE_KEY, JSON.stringify(nextState))
    setNotificationState(nextState)

    const generated = getGeneratedNotifications()

    const visible = generated
      .filter(item => !nextState.deletedIds.includes(item.id))
      .map(item => ({
        ...item,
        isRead: nextState.readIds.includes(item.id)
      }))

    setNotifications(visible)

    window.dispatchEvent(new Event('studyflow-notifications-updated'))
  }

  const markNotificationRead = id => {
    const nextState = {
      ...notificationState,
      readIds: [...new Set([...notificationState.readIds, id])]
    }

    saveNotificationState(nextState)
  }

  const markAllNotificationsRead = () => {
    const nextState = {
      ...notificationState,
      readIds: [
        ...new Set([
          ...notificationState.readIds,
          ...notifications.map(item => item.id)
        ])
      ]
    }

    saveNotificationState(nextState)
  }

  const handleNotificationClick = item => {
    if (!item.isRead) {
      markNotificationRead(item.id)
    }

    setOpenDropdown(null)
    navigate('/dashboard/notifications')
  }

  const handleViewAll = () => {
    setOpenDropdown(null)
    navigate('/dashboard/notifications')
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

  const getNotificationIcon = type => {
    if (type === 'task') return ClipboardList
    if (type === 'schedule') return CalendarDays
    return Sun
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

        {/* Notifications Dropdown */}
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
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.18 }}
              >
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

                {unreadCount > 0 && (
                  <button
                    className='notification-mark-all'
                    onClick={markAllNotificationsRead}
                  >
                    <CheckCheck size={15} />
                    Mark all as read
                  </button>
                )}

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
