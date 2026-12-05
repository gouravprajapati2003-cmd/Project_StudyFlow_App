import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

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
  Sun,
  AlertTriangle,
  Inbox,
  Settings2,
  RefreshCw
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import { useTheme } from '../../context/ThemeContext'

import {
  fetchGeneratedNotifications,
  readNotificationState,
  saveNotificationState,
  getLocalDate
} from '../../utils/notificationUtils'

import '../../styles/Notifications.css'

const FILTERS = ['All', 'Unread', 'Read', 'Tasks', 'Schedule', 'Routine']

// Safely normalize notification state.
const normalizeNotificationState = state => ({
  readIds: Array.isArray(state?.readIds) ? state.readIds.map(String) : [],

  deletedIds: Array.isArray(state?.deletedIds)
    ? state.deletedIds.map(String)
    : []
})

// Safely normalize notification records.
const normalizeNotification = item => {
  if (!item || typeof item !== 'object') return null

  const id = item.id ?? item._id

  if (id === undefined || id === null || id === '') {
    return null
  }

  const type = ['task', 'schedule', 'routine'].includes(item.type)
    ? item.type
    : 'routine'

  return {
    ...item,
    id: String(id),
    type,
    title: String(item.title || 'StudyFlow Reminder'),
    message: String(item.message || ''),
    detail: String(item.detail || ''),
    source: String(item.source || 'StudyFlow'),
    date: String(item.date || ''),
    time: String(item.time || '')
  }
}

// Get account identity for detecting account changes.
const getCurrentAccount = () => {
  try {
    const storedUser = JSON.parse(localStorage.getItem('userData') || '{}')

    const user = storedUser.user || storedUser.data?.user || storedUser

    return String(
      user._id ||
        user.id ||
        user.userId ||
        localStorage.getItem('userToken') ||
        'guest'
    )
  } catch {
    return localStorage.getItem('userToken') || 'guest'
  }
}

const Notifications = () => {
  const { activeTheme } = useTheme()

  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [notifications, setNotifications] = useState([])

  const [notificationState, setNotificationState] = useState(() =>
    normalizeNotificationState(readNotificationState())
  )

  const [activeFilter, setActiveFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')

  const [showPreferences, setShowPreferences] = useState(false)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [accountKey, setAccountKey] = useState(getCurrentAccount)

  // Prevent stale API responses from overwriting newer results.
  const requestIdRef = useRef(0)

  // Prevent state updates after component unmount.
  const mountedRef = useRef(false)

  // Track latest account.
  const accountRef = useRef(accountKey)

  // Keep account ref synchronized.
  useEffect(() => {
    accountRef.current = accountKey
  }, [accountKey])

  // Mount/unmount tracking.
  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      requestIdRef.current += 1
    }
  }, [])

  // Fetch generated notifications.
  const refreshNotifications = useCallback(async (showLoader = true) => {
    const currentRequestId = ++requestIdRef.current
    const requestedAccount = accountRef.current

    if (showLoader) {
      setLoading(true)
    }

    setRefreshing(true)
    setError('')

    try {
      const data = await fetchGeneratedNotifications()

      // Ignore stale requests.
      if (
        !mountedRef.current ||
        currentRequestId !== requestIdRef.current ||
        requestedAccount !== getCurrentAccount()
      ) {
        return
      }

      const normalizedData = Array.isArray(data)
        ? data.map(normalizeNotification).filter(Boolean)
        : []

      setNotifications(normalizedData)
      setError('')
    } catch (err) {
      console.error('Notifications loading error:', err)

      if (
        !mountedRef.current ||
        currentRequestId !== requestIdRef.current ||
        requestedAccount !== getCurrentAccount()
      ) {
        return
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to load notifications. Please try again.'
      )
    } finally {
      if (
        mountedRef.current &&
        currentRequestId === requestIdRef.current &&
        requestedAccount === getCurrentAccount()
      ) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [])

  // Initial fetch and event listeners.
  useEffect(() => {
    refreshNotifications()

    const handleFocus = () => {
      refreshNotifications(false)

      setNotificationState(normalizeNotificationState(readNotificationState()))
    }

    const handleStorage = event => {
      if (event.key === null || event.key === 'studyflow_notification_state') {
        setNotificationState(
          normalizeNotificationState(readNotificationState())
        )
      }

      // Account changed in another tab.
      if (
        event.key === null ||
        event.key === 'userData' ||
        event.key === 'userToken'
      ) {
        const nextAccount = getCurrentAccount()

        if (nextAccount !== accountRef.current) {
          accountRef.current = nextAccount
          setAccountKey(nextAccount)
        }
      }
    }

    const handleNotificationRefresh = () => {
      refreshNotifications(false)
    }

    window.addEventListener('focus', handleFocus)
    window.addEventListener('storage', handleStorage)

    window.addEventListener(
      'studyflow:refresh-notifications',
      handleNotificationRefresh
    )

    return () => {
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('storage', handleStorage)

      window.removeEventListener(
        'studyflow:refresh-notifications',
        handleNotificationRefresh
      )
    }
  }, [refreshNotifications])

  // Save notification state.
  useEffect(() => {
    saveNotificationState(notificationState)

    window.dispatchEvent(
      new CustomEvent('studyflow:notification-state-updated')
    )
  }, [notificationState])

  // Handle account changes in the current tab.
  useEffect(() => {
    if (accountRef.current !== accountKey) {
      accountRef.current = accountKey
    }

    // Invalidate old requests.
    requestIdRef.current += 1

    setNotifications([])
    setNotificationState(normalizeNotificationState(readNotificationState()))

    setLoading(true)
    setError('')

    refreshNotifications()
  }, [accountKey, refreshNotifications])

  // Visible notifications.
  const visibleNotifications = useMemo(() => {
    const deletedIds = new Set(notificationState.deletedIds)
    const readIds = new Set(notificationState.readIds)

    return notifications
      .filter(item => !deletedIds.has(item.id))
      .map(item => ({
        ...item,
        isRead: readIds.has(item.id)
      }))
  }, [notifications, notificationState])

  // Unread count.
  const unreadCount = useMemo(
    () => visibleNotifications.filter(item => !item.isRead).length,
    [visibleNotifications]
  )

  // Today's notifications.
  const todayCount = useMemo(() => {
    const today = getLocalDate()

    return visibleNotifications.filter(item => item.date === today).length
  }, [visibleNotifications])

  // Filter and search.
  const filteredNotifications = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    return visibleNotifications.filter(item => {
      const matchesFilter =
        activeFilter === 'All' ||
        (activeFilter === 'Unread' && !item.isRead) ||
        (activeFilter === 'Read' && item.isRead) ||
        (activeFilter === 'Tasks' && item.type === 'task') ||
        (activeFilter === 'Schedule' && item.type === 'schedule') ||
        (activeFilter === 'Routine' && item.type === 'routine')

      const searchableText = [
        item.title,
        item.message,
        item.detail,
        item.source
      ]
        .join(' ')
        .toLowerCase()

      const matchesSearch = !search || searchableText.includes(search)

      return matchesFilter && matchesSearch
    })
  }, [visibleNotifications, activeFilter, searchTerm])

  // Mark one notification as read.
  const markRead = useCallback(id => {
    const notificationId = String(id)

    setNotificationState(previous => {
      if (previous.readIds.includes(notificationId)) {
        return previous
      }

      return {
        ...previous,
        readIds: [...previous.readIds, notificationId]
      }
    })
  }, [])

  // Mark all notifications as read.
  const markAllRead = useCallback(() => {
    setNotificationState(previous => ({
      ...previous,

      readIds: [
        ...new Set([
          ...previous.readIds,
          ...visibleNotifications.map(item => item.id)
        ])
      ]
    }))
  }, [visibleNotifications])

  // Delete one notification.
  const deleteNotification = useCallback(id => {
    const notificationId = String(id)

    setNotificationState(previous => ({
      ...previous,

      deletedIds: [...new Set([...previous.deletedIds, notificationId])],

      readIds: previous.readIds.filter(itemId => itemId !== notificationId)
    }))
  }, [])

  // Clear all read notifications.
  const clearRead = useCallback(() => {
    const readIds = visibleNotifications
      .filter(item => item.isRead)
      .map(item => item.id)

    if (!readIds.length) return

    setNotificationState(previous => ({
      ...previous,

      deletedIds: [...new Set([...previous.deletedIds, ...readIds])],

      readIds: previous.readIds.filter(id => !readIds.includes(id))
    }))
  }, [visibleNotifications])

  // Notification icon.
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
          {/* HEADER */}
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
                type='button'
                className='notifications-preferences-btn'
                onClick={() => setShowPreferences(value => !value)}
                aria-expanded={showPreferences}
              >
                <Settings2 size={17} />
                Preferences
              </button>

              <button
                type='button'
                className='notifications-mark-all-btn'
                onClick={markAllRead}
                disabled={!unreadCount}
              >
                <CheckCheck size={17} />
                Mark all as read
              </button>

              <button
                type='button'
                className='notifications-refresh-btn'
                onClick={() => refreshNotifications()}
                disabled={refreshing}
                title='Refresh notifications'
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? 'is-spinning' : ''}
                />
                Refresh
              </button>
            </div>
          </motion.div>

          {/* SUMMARY CARDS */}
          <div className='notifications-summary-grid'>
            {[
              {
                label: 'Total Notifications',
                value: visibleNotifications.length,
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

          {/* PREFERENCES */}
          <AnimatePresence>
            {showPreferences && (
              <motion.section
                className='notifications-preferences'
                initial={{
                  opacity: 0,
                  height: 0,
                  y: -8
                }}
                animate={{
                  opacity: 1,
                  height: 'auto',
                  y: 0
                }}
                exit={{
                  opacity: 0,
                  height: 0,
                  y: -8
                }}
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

          {/* MAIN PANEL */}
          <section className='notifications-panel'>
            {/* TOOLBAR */}
            <div className='notifications-toolbar'>
              <div className='notifications-filter-tabs'>
                {FILTERS.map(filter => (
                  <button
                    type='button'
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
                  aria-label='Search notifications'
                />
              </div>
            </div>

            {/* LIST HEADING */}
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
                type='button'
                onClick={clearRead}
                disabled={!visibleNotifications.some(item => item.isRead)}
              >
                <Trash2 size={15} />
                Clear read
              </button>
            </div>

            {/* NOTIFICATION LIST */}
            <div className='notifications-list'>
              {loading ? (
                <div className='notifications-empty'>
                  <div>
                    <RefreshCw size={30} className='is-spinning' />
                  </div>

                  <h3>Loading notifications</h3>

                  <p>Getting your latest tasks and activities...</p>
                </div>
              ) : error ? (
                <div className='notifications-empty'>
                  <div>
                    <AlertTriangle size={32} />
                  </div>

                  <h3>Couldn't load notifications</h3>

                  <p>{error}</p>

                  <button
                    type='button'
                    className='notifications-retry-btn'
                    onClick={() => refreshNotifications()}
                  >
                    <RefreshCw size={15} />
                    Try again
                  </button>
                </div>
              ) : (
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
                          initial={{
                            opacity: 0,
                            y: 14
                          }}
                          animate={{
                            opacity: 1,
                            y: 0
                          }}
                          exit={{
                            opacity: 0,
                            x: 18
                          }}
                          transition={{
                            delay: index * 0.025,
                            duration: 0.25
                          }}
                        >
                          <div
                            className={`notification-item-icon ${item.type}`}
                          >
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
                                <Clock3 size={13} />
                                {item.detail}
                              </span>

                              <span>{item.source}</span>
                            </div>
                          </div>

                          <div className='notification-item-actions'>
                            {!item.isRead && (
                              <button
                                type='button'
                                title='Mark as read'
                                aria-label='Mark as read'
                                onClick={() => markRead(item.id)}
                              >
                                <Check size={17} />
                              </button>
                            )}

                            <button
                              type='button'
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
                      initial={{
                        opacity: 0,
                        y: 12
                      }}
                      animate={{
                        opacity: 1,
                        y: 0
                      }}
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
              )}
            </div>
          </section>

          {/* FOOTNOTE */}
          <p className='notifications-footnote'>
            <AlertTriangle size={14} />

            <span>
              Reminders are generated from your saved data when StudyFlow loads
              notifications. Browser push notifications can be added separately.
            </span>
          </p>
        </main>
      </div>
    </div>
  )
}

export default Notifications
