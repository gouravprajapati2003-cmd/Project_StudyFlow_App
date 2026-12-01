import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  Clock3,
  Trash2,
  Search,
  ClipboardList,
  BookOpen,
  Sun,
  AlertTriangle,
  Inbox,
  Filter,
  ArrowUpRight,
  Settings2
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import { useTheme } from '../../context/ThemeContext'
import '../../styles/Notifications.css'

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

const readState = () => {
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

const localDateKey = date => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const todayKey = localDateKey(new Date())
const weekday = new Date().getDay()

const formatDate = value => {
  if (!value) return 'Date not set'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const formatTime = value => {
  if (!value) return ''
  const [hours, minutes] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(hours || 0, minutes || 0, 0, 0)
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit'
  })
}

const getGeneratedNotifications = () => {
  const tasks = readArray(TASKS_KEY)
  const schedule = readArray(SCHEDULE_KEY)
  const routines = readArray(ROUTINE_KEY)
  const items = []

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
      detail: `Due ${formatDate(task.dueDate)}${
        task.priority ? ` · ${task.priority} priority` : ''
      }`,
      date: task.dueDate,
      time: '09:00',
      priority: task.priority || 'Medium',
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
        formatTime(startTime) || 'Today'
      }`,
      date: todayKey,
      time: startTime || '23:59',
      priority: 'Medium',
      source: 'My Schedule'
    })
  })

  routines.forEach(routine => {
    const days = routine.days || []
    if (days.length && !days.some(day => Number(day) === weekday)) return
    if (routine.completedDates?.includes?.(todayKey)) return

    items.push({
      id: `routine-${routine.id}`,
      type: 'routine',
      title: 'Daily routine reminder',
      message: routine.title || 'Routine activity',
      detail: `${routine.category || 'Personal'} · ${formatTime(
        routine.startTime
      )}`,
      date: todayKey,
      time: routine.startTime || '23:59',
      priority: 'Low',
      source: 'Daily Routine'
    })
  })

  return items.sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  )
}

const FILTERS = ['All', 'Unread', 'Read', 'Tasks', 'Schedule', 'Routine']

const Notifications = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [notificationState, setNotificationState] = useState(readState)
  const [activeFilter, setActiveFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [showPreferences, setShowPreferences] = useState(false)
  const { activeTheme } = useTheme()

  useEffect(() => {
    const refresh = () => {
      setRefreshKey(value => value + 1)
      setNotificationState(readState())
    }
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STATE_KEY, JSON.stringify(notificationState))
  }, [notificationState])

  const notifications = useMemo(() => {
    const generated = getGeneratedNotifications()
    return generated
      .filter(item => !notificationState.deletedIds.includes(item.id))
      .map(item => ({
        ...item,
        isRead: notificationState.readIds.includes(item.id)
      }))
  }, [refreshKey, notificationState])

  const unreadCount = notifications.filter(item => !item.isRead).length
  const todayCount = notifications.filter(item => item.date === todayKey).length

  const filteredNotifications = notifications.filter(item => {
    const matchesFilter =
      activeFilter === 'All' ||
      (activeFilter === 'Unread' && !item.isRead) ||
      (activeFilter === 'Read' && item.isRead) ||
      (activeFilter === 'Tasks' && item.type === 'task') ||
      (activeFilter === 'Schedule' && item.type === 'schedule') ||
      (activeFilter === 'Routine' && item.type === 'routine')

    const search = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !search ||
      `${item.title} ${item.message} ${item.detail} ${item.source}`
        .toLowerCase()
        .includes(search)

    return matchesFilter && matchesSearch
  })

  const markRead = id => {
    setNotificationState(previous => ({
      ...previous,
      readIds: previous.readIds.includes(id)
        ? previous.readIds
        : [...previous.readIds, id]
    }))
  }

  const markAllRead = () => {
    setNotificationState(previous => ({
      ...previous,
      readIds: [
        ...new Set([...previous.readIds, ...notifications.map(item => item.id)])
      ]
    }))
  }

  const deleteNotification = id => {
    setNotificationState(previous => ({
      ...previous,
      deletedIds: [...new Set([...previous.deletedIds, id])]
    }))
  }

  const clearRead = () => {
    const readItems = notifications
      .filter(item => item.isRead)
      .map(item => item.id)
    setNotificationState(previous => ({
      ...previous,
      deletedIds: [...new Set([...previous.deletedIds, ...readItems])]
    }))
  }

  const getIcon = type => {
    if (type === 'task') return ClipboardList
    if (type === 'schedule') return CalendarDays
    return Sun
  }

  return (
    <div
      className={`dashboard-layout notifications-layout ${
        activeTheme === 'dark' ? 'theme-dark' : 'theme-light'
      }`}
      data-theme={activeTheme}
    >
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='dashboard-content notifications-page'>
          <motion.div
            className='notifications-header'
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div>
              <span className='section-eyebrow'>STAY IN THE LOOP</span>
              <h1>Notifications</h1>
              <p>
                Keep track of your study sessions, task deadlines and daily
                routine.
              </p>
            </div>
            <div className='notifications-header-actions'>
              <button
                className='notifications-preferences-btn'
                onClick={() => setShowPreferences(value => !value)}
              >
                <Settings2 size={17} />
                Preferences
              </button>
              <button
                className='notifications-mark-all-btn'
                onClick={markAllRead}
                disabled={!unreadCount}
              >
                <CheckCheck size={17} />
                Mark all as read
              </button>
            </div>
          </motion.div>

          <div className='notifications-summary-grid'>
            {[
              {
                label: 'Total Notifications',
                value: notifications.length,
                icon: Bell,
                tone: 'coral'
              },
              {
                label: 'Unread',
                value: unreadCount,
                icon: BellRing,
                tone: 'amber'
              },
              {
                label: 'Today',
                value: todayCount,
                icon: CalendarDays,
                tone: 'teal'
              }
            ].map((stat, index) => {
              const Icon = stat.icon
              return (
                <motion.div
                  className='notifications-summary-card'
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  whileHover={{ y: -5 }}
                >
                  <div className={`notifications-summary-icon ${stat.tone}`}>
                    <Icon size={20} />
                  </div>
                  <span>{stat.label}</span>
                  <strong>{String(stat.value).padStart(2, '0')}</strong>
                </motion.div>
              )
            })}
          </div>

          <AnimatePresence>
            {showPreferences && (
              <motion.section
                className='notifications-preferences'
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
              >
                <div>
                  <strong>Reminder sources</strong>
                  <p>
                    Notifications are generated from your saved Tasks, Schedule
                    and Daily Routine.
                  </p>
                </div>
                <span className='notifications-live-status'>
                  <i /> Active
                </span>
              </motion.section>
            )}
          </AnimatePresence>

          <section className='notifications-panel'>
            <div className='notifications-toolbar'>
              <div className='notifications-filter-tabs'>
                {FILTERS.map(filter => (
                  <button
                    key={filter}
                    className={activeFilter === filter ? 'active' : ''}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter}
                    {filter === 'Unread' && unreadCount > 0 && (
                      <span>{unreadCount}</span>
                    )}
                  </button>
                ))}
              </div>
              <div className='notifications-search'>
                <Search size={17} />
                <input
                  type='search'
                  placeholder='Search notifications...'
                  value={searchTerm}
                  onChange={event => setSearchTerm(event.target.value)}
                />
              </div>
            </div>

            <div className='notifications-list-heading'>
              <div>
                <h2>
                  {activeFilter === 'All'
                    ? 'Recent activity'
                    : `${activeFilter} notifications`}
                </h2>
                <p>
                  {filteredNotifications.length} notification
                  {filteredNotifications.length === 1 ? '' : 's'} found
                </p>
              </div>
              <button
                onClick={clearRead}
                disabled={!notifications.some(item => item.isRead)}
              >
                <Trash2 size={15} /> Clear read
              </button>
            </div>

            <div className='notifications-list'>
              <AnimatePresence mode='popLayout'>
                {filteredNotifications.length ? (
                  filteredNotifications.map((item, index) => {
                    const Icon = getIcon(item.type)
                    return (
                      <motion.article
                        className={`notification-item ${
                          item.isRead ? 'is-read' : 'is-unread'
                        } ${item.type}`}
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 18 }}
                        transition={{ delay: index * 0.025, duration: 0.25 }}
                      >
                        <div className={`notification-item-icon ${item.type}`}>
                          <Icon size={20} />
                        </div>
                        <div className='notification-item-content'>
                          <div className='notification-item-title-row'>
                            <h3>{item.title}</h3>
                            {!item.isRead && (
                              <span className='notification-unread-dot' />
                            )}
                          </div>
                          <p>{item.message}</p>
                          <div className='notification-item-meta'>
                            <span>
                              <Clock3 size={13} /> {item.detail}
                            </span>
                            <span>{item.source}</span>
                          </div>
                        </div>
                        <div className='notification-item-actions'>
                          {!item.isRead && (
                            <button
                              title='Mark as read'
                              aria-label='Mark as read'
                              onClick={() => markRead(item.id)}
                            >
                              <Check size={17} />
                            </button>
                          )}
                          <button
                            title='Delete notification'
                            aria-label='Delete notification'
                            onClick={() => deleteNotification(item.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </motion.article>
                    )
                  })
                ) : (
                  <motion.div
                    className='notifications-empty'
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div>
                      <Inbox size={34} />
                    </div>
                    <h3>No notifications found</h3>
                    <p>
                      {searchTerm
                        ? 'Try another search term.'
                        : 'You are all caught up. Add tasks or activities to see reminders here.'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
          <p className='notifications-footnote'>
            <AlertTriangle size={14} />
            Reminders are currently shown inside StudyFlow when this page is
            opened. Browser push notifications can be added in a later step.
          </p>
        </main>
      </div>
    </div>
  )
}

export default Notifications
