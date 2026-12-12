
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'

import {
  BarChart3,
  Clock3,
  Target,
  TrendingUp,
  CalendarDays,
  CheckCircle2,
  Flame,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Activity,
  Dumbbell,
  Coffee,
  Moon,
  BriefcaseBusiness,
  Sparkles,
  RefreshCw,
  WifiOff
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import API from '../../services/api'

import {
  getSchedulesOffline,
  saveSchedulesOffline,
  getDailyRoutinesOffline,
  saveDailyRoutinesOffline
} from '../../services/offlineDB'

import '../../styles/Analytics.css'

const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday'
]

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const parseDate = value => {
  if (!value) return null

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null

    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }

  const dateString = String(value).slice(0, 10)
  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/)

  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

const getDateString = value => {
  if (!value) return ''

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : getLocalDate(value)
  }

  if (typeof value === 'string') {
    return value.slice(0, 10)
  }

  return ''
}

const getWeekStart = date => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7))

  return result
}

const getWeekDates = date => {
  const start = getWeekStart(date)

  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start)
    current.setDate(start.getDate() + index)

    return current
  })
}

const extractArray = (response, preferredKeys = []) => {
  const body = response?.data

  if (Array.isArray(body)) return body

  const keys = [
    ...preferredKeys,
    'data',
    'schedule',
    'schedules',
    'routines',
    'dailyRoutines',
    'items'
  ]

  for (const key of keys) {
    if (Array.isArray(body?.[key])) {
      return body[key]
    }
  }

  for (const key of keys) {
    if (Array.isArray(body?.data?.[key])) {
      return body.data[key]
    }
  }

  throw new Error('Invalid analytics data received from server.')
}

const timeToMinutes = value => {
  if (typeof value !== 'string') return null

  const match = value.match(/^(\d{1,2}):(\d{2})$/)

  if (!match) return null

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null
  }

  return hours * 60 + minutes
}

const getDuration = item => {
  const start = item.startTime || item.start || item.from
  const end = item.endTime || item.end || item.to

  if (start && end) {
    const startMinutes = timeToMinutes(start)
    const endMinutes = timeToMinutes(end)

    if (startMinutes === null || endMinutes === null) {
      return 0
    }

    let difference = endMinutes - startMinutes

    if (difference < 0) {
      difference += 24 * 60
    }

    if (difference <= 0) return 0

    return difference / 60
  }

  const duration = Number(item.durationMinutes ?? item.duration ?? 0)

  if (!Number.isFinite(duration) || duration <= 0) {
    return 0
  }

  return duration / 60
}

const getCategory = item => {
  const category = String(
    item.category || item.type || item.activityType || 'Other'
  ).toLowerCase()

  if (
    category.includes('study') ||
    category.includes('learn') ||
    category.includes('academic')
  ) {
    return 'Study'
  }

  if (
    category.includes('exercise') ||
    category.includes('health') ||
    category.includes('workout')
  ) {
    return 'Exercise'
  }

  if (category.includes('break')) return 'Break'
  if (category.includes('sleep')) return 'Sleep'

  if (category.includes('meal') || category.includes('food')) {
    return 'Meals'
  }

  if (category.includes('personal')) return 'Personal'

  return 'Other'
}

const getDateValue = item => {
  return item.date || item.activityDate || item.startDate || item.day || ''
}

const getRepeatDays = item => {
  const days =
    item.days || item.repeatDays || item.selectedDays || item.weekdays || []

  return Array.isArray(days) ? days : []
}

const matchesWeekday = (days, date) => {
  if (!Array.isArray(days) || !days.length) {
    return false
  }

  const currentDay = date.getDay()
  const currentDayName = DAY_NAMES[currentDay]

  return days.some(day => {
    const value = String(day).toLowerCase().trim()

    return (
      Number(day) === currentDay ||
      value === currentDayName ||
      value === currentDayName.slice(0, 3)
    )
  })
}

const occursOnDate = (item, date) => {
  if (!item || !(date instanceof Date)) return false

  const dateKey = getLocalDate(date)
  const itemDate = parseDate(getDateValue(item))

  const startDate = parseDate(
    item.startDate || item.createdDate || getDateValue(item)
  )

  const endDate = parseDate(item.endDate || item.repeatUntil || item.until)

  if (startDate && date < startDate) return false
  if (endDate && date > endDate) return false

  if (item.source === 'routine') {
    return matchesWeekday(getRepeatDays(item), date)
  }

  const repeat = String(
    item.repeat || item.repeatType || item.recurrence || 'Once'
  ).toLowerCase()

  if (repeat === 'daily') {
    return true
  }

  if (repeat === 'weekly' || repeat === 'every week') {
    const days = getRepeatDays(item)

    if (days.length) {
      return matchesWeekday(days, date)
    }

    return itemDate ? itemDate.getDay() === date.getDay() : false
  }

  if (repeat === 'monthly' || repeat === 'every month') {
    return itemDate ? itemDate.getDate() === date.getDate() : false
  }

  return getDateString(getDateValue(item)) === dateKey
}

const isCompleted = (item, date) => {
  if (!item) return false

  const dateKey = getLocalDate(date)

  const completedDates = item.completedDates || item.completedOn || []

  if (Array.isArray(completedDates)) {
    if (completedDates.some(value => getDateString(value) === dateKey)) {
      return true
    }
  } else if (
    completedDates &&
    typeof completedDates === 'object' &&
    completedDates[dateKey]
  ) {
    return true
  }

  if (item.source === 'routine') {
    return false
  }

  return (
    item.completed === true ||
    item.isCompleted === true ||
    item.status === 'Completed'
  )
}

const getHoursLabel = hours => {
  const value = Number(hours) || 0

  if (value <= 0) return '0 min'

  if (value < 1) {
    return `${Math.round(value * 60)} min`
  }

  return `${Number(value.toFixed(1))} hrs`
}

const categoryConfig = {
  Study: { icon: BookOpen, color: '#E97860' },
  Exercise: { icon: Dumbbell, color: '#168F83' },
  Break: { icon: Coffee, color: '#D9A441' },
  Sleep: { icon: Moon, color: '#8D83CB' },
  Meals: { icon: Coffee, color: '#D98A57' },
  Personal: {
    icon: BriefcaseBusiness,
    color: '#5598C6'
  },
  Other: { icon: Activity, color: '#9295A3' }
}

const getAccountKey = () => {
  try {
    const storedUser = JSON.parse(localStorage.getItem('userData') || '{}')

    const user = storedUser.user || storedUser.data?.user || storedUser

    const userId = user._id || user.id || user.userId

    if (userId) return String(userId)
  } catch {
    // Use authentication token as fallback.
  }

  return localStorage.getItem('userToken') || 'guest'
}

const Analytics = () => {
  const { activeTheme } = useTheme()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [weekOffset, setWeekOffset] = useState(0)

  const [schedule, setSchedule] = useState([])
  const [routines, setRoutines] = useState([])

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [accountKey, setAccountKey] = useState(getAccountKey)

  const [isOfflineMode, setIsOfflineMode] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  )

  // Only show a message while the browser is offline.
  const [connectionMessage, setConnectionMessage] = useState(false)

  const requestIdRef = useRef(0)

  // Keep account identity updated across browser tabs.
  useEffect(() => {
    const handleStorageChange = event => {
      if (
        event.key === null ||
        event.key === 'userData' ||
        event.key === 'userToken'
      ) {
        setAccountKey(getAccountKey())
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  // Load cached data when offline.
  const loadOfflineAnalytics = useCallback(
    async (requestedAccount, currentRequestId) => {
      try {
        const [cachedSchedule, cachedRoutines] = await Promise.all([
          getSchedulesOffline(requestedAccount),
          getDailyRoutinesOffline(requestedAccount)
        ])

        if (
          currentRequestId !== requestIdRef.current ||
          requestedAccount !== getAccountKey()
        ) {
          return
        }

        const scheduleItems = Array.isArray(cachedSchedule)
          ? cachedSchedule
          : []

        const routineItems = Array.isArray(cachedRoutines)
          ? cachedRoutines
          : []

        setSchedule(scheduleItems)
        setRoutines(routineItems)

        const currentlyOffline =
          typeof navigator !== 'undefined' && !navigator.onLine

        setIsOfflineMode(currentlyOffline)
        setConnectionMessage(currentlyOffline)

        if (!scheduleItems.length && !routineItems.length) {
          const message = currentlyOffline
            ? 'No saved analytics data is available offline. Connect to the internet once to load and save your data.'
            : 'Unable to refresh analytics. Please try again.'

          setLoadError(message)
        } else {
          setLoadError('')
        }
      } catch (error) {
        console.error('Offline analytics cache error:', error)

        if (
          currentRequestId !== requestIdRef.current ||
          requestedAccount !== getAccountKey()
        ) {
          return
        }

        setSchedule([])
        setRoutines([])

        const currentlyOffline =
          typeof navigator !== 'undefined' && !navigator.onLine

        setIsOfflineMode(currentlyOffline)
        setConnectionMessage(currentlyOffline)

        setLoadError(
          currentlyOffline
            ? 'Unable to load saved analytics data. Please reconnect to the internet and try again.'
            : 'Unable to load analytics data. Please try again.'
        )
      } finally {
        if (
          currentRequestId === requestIdRef.current &&
          requestedAccount === getAccountKey()
        ) {
          setLoading(false)
        }
      }
    },
    []
  )

  // Fetch fresh data online and save it to IndexedDB.
  const fetchAnalyticsData = useCallback(
    async (forceOffline = false) => {
      const currentRequestId = ++requestIdRef.current
      const requestedAccount = accountKey

      setLoading(true)
      setLoadError('')

      const offline =
        forceOffline ||
        (typeof navigator !== 'undefined' && !navigator.onLine)

      if (offline) {
        setIsOfflineMode(true)
        setConnectionMessage(true)

        await loadOfflineAnalytics(requestedAccount, currentRequestId)
        return
      }

      try {
        const [scheduleResponse, routineResponse] = await Promise.all([
          API.get('/schedule'),
          API.get('/daily-routines')
        ])

        const scheduleItems = extractArray(scheduleResponse, [
          'schedule',
          'schedules',
          'activities'
        ])

        const routineItems = extractArray(routineResponse, [
          'routines',
          'dailyRoutines'
        ])

        if (
          currentRequestId !== requestIdRef.current ||
          requestedAccount !== getAccountKey()
        ) {
          return
        }

        setSchedule(scheduleItems)
        setRoutines(routineItems)
        setIsOfflineMode(false)
        setConnectionMessage(false)
        setLoadError('')

        // Save fresh server data for future offline viewing.
        const cacheResults = await Promise.allSettled([
          saveSchedulesOffline(requestedAccount, scheduleItems),
          saveDailyRoutinesOffline(requestedAccount, routineItems)
        ])

        cacheResults.forEach((result, index) => {
          if (result.status === 'rejected') {
            console.warn(
              index === 0
                ? 'Unable to cache schedule data:'
                : 'Unable to cache daily routine data:',
              result.reason
            )
          }
        })
      } catch (error) {
        console.error('Analytics data loading error:', error)

        if (
          currentRequestId !== requestIdRef.current ||
          requestedAccount !== getAccountKey()
        ) {
          return
        }

        // If the browser is actually offline, show the offline message.
        const currentlyOffline =
          typeof navigator !== 'undefined' && !navigator.onLine

        setIsOfflineMode(currentlyOffline)
        setConnectionMessage(currentlyOffline)

        // Use account-specific IndexedDB cache.
        await loadOfflineAnalytics(requestedAccount, currentRequestId)
      } finally {
        if (
          currentRequestId === requestIdRef.current &&
          requestedAccount === getAccountKey()
        ) {
          setLoading(false)
        }
      }
    },
    [accountKey, loadOfflineAnalytics]
  )

  // Load data when the account changes.
  useEffect(() => {
    setSchedule([])
    setRoutines([])
    setLoading(true)
    setLoadError('')

    const currentlyOffline =
      typeof navigator !== 'undefined' && !navigator.onLine

    setIsOfflineMode(currentlyOffline)
    setConnectionMessage(currentlyOffline)

    fetchAnalyticsData()

    return () => {
      requestIdRef.current += 1
    }
  }, [fetchAnalyticsData])

  // Automatically switch between online and offline modes.
  useEffect(() => {
    const handleOffline = () => {
      setIsOfflineMode(true)
      setConnectionMessage(true)

      fetchAnalyticsData(true)
    }

    const handleOnline = () => {
      setIsOfflineMode(false)

      // Remove offline message immediately.
      setConnectionMessage(false)

      // Refresh analytics with latest server data.
      fetchAnalyticsData(false)
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    // Handle page opening when already offline.
    if (!navigator.onLine) {
      handleOffline()
    }

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [fetchAnalyticsData])

  const weekDates = useMemo(() => {
    const current = new Date()

    current.setDate(current.getDate() + weekOffset * 7)

    return getWeekDates(current)
  }, [weekOffset])

  const analytics = useMemo(() => {
    const allItems = [
      ...schedule.map(item => ({
        ...item,
        source: 'schedule'
      })),

      ...routines.map(item => ({
        ...item,
        source: 'routine'
      }))
    ]

    const dailyData = weekDates.map(date => {
      const activities = allItems.filter(item => occursOnDate(item, date))

      const studyActivities = activities.filter(
        item => getCategory(item) === 'Study'
      )

      const studyHours = studyActivities.reduce(
        (total, item) => total + getDuration(item),
        0
      )

      const completed = activities.filter(item =>
        isCompleted(item, date)
      ).length

      return {
        date,
        key: getLocalDate(date),

        day: date.toLocaleDateString('en-US', {
          weekday: 'short'
        }),

        studyHours,
        totalActivities: activities.length,
        completed,

        completionRate: activities.length
          ? Math.round((completed / activities.length) * 100)
          : 0
      }
    })

    const totalStudyHours = dailyData.reduce(
      (total, day) => total + day.studyHours,
      0
    )

    const totalActivities = dailyData.reduce(
      (total, day) => total + day.totalActivities,
      0
    )

    const completedActivities = dailyData.reduce(
      (total, day) => total + day.completed,
      0
    )

    const completionRate = totalActivities
      ? Math.round((completedActivities / totalActivities) * 100)
      : 0

    const productiveDay = [...dailyData].sort(
      (a, b) => b.studyHours - a.studyHours
    )[0]

    const categoryTotals = Object.keys(categoryConfig)
      .map(category => {
        const hours = weekDates.reduce((total, date) => {
          const categoryHours = allItems
            .filter(
              item => occursOnDate(item, date) && getCategory(item) === category
            )
            .reduce((sum, item) => sum + getDuration(item), 0)

          return total + categoryHours
        }, 0)

        return {
          category,
          hours,
          ...categoryConfig[category]
        }
      })
      .filter(item => item.hours > 0)

    const todayKey = getLocalDate(new Date())
    const todayData = dailyData.find(day => day.key === todayKey)

    const previousDates = getWeekDates(
      new Date(
        weekDates[0].getFullYear(),
        weekDates[0].getMonth(),
        weekDates[0].getDate() - 7
      )
    )

    const previousWeekStudyHours = previousDates.reduce((total, date) => {
      const hours = allItems
        .filter(
          item => occursOnDate(item, date) && getCategory(item) === 'Study'
        )
        .reduce((sum, item) => sum + getDuration(item), 0)

      return total + hours
    }, 0)

    const weeklyChange =
      previousWeekStudyHours > 0
        ? Math.round(
            ((totalStudyHours - previousWeekStudyHours) /
              previousWeekStudyHours) *
              100
          )
        : null

    return {
      dailyData,
      totalStudyHours,
      totalActivities,
      completedActivities,
      completionRate,
      productiveDay,
      categoryTotals,
      todayData,
      weeklyChange
    }
  }, [schedule, routines, weekDates])

  const maxStudyHours = Math.max(
    1,
    ...analytics.dailyData.map(day => day.studyHours)
  )

  const weekLabel = `${weekDates[0].toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  })} – ${weekDates[6].toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })}`

  const isCurrentWeek = weekOffset === 0
  const todayData = analytics.todayData

  return (
    <div
      className={`analytics-layout ${
        activeTheme === 'dark' ? 'theme-dark' : 'theme-light'
      }`}
      data-theme={activeTheme}
    >
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='analytics-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='analytics-content'>
          <motion.div
            className='analytics-heading'
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div>
              <span className='analytics-eyebrow'>
                <Sparkles size={15} /> YOUR LEARNING INSIGHTS
              </span>

              <h1>Study Analytics</h1>

              <p>
                Understand your habits, track your progress and stay consistent.
              </p>
            </div>

            <div className='analytics-week-navigation'>
              <button
                type='button'
                onClick={() => setWeekOffset(value => value - 1)}
                aria-label='Previous week'
              >
                <ChevronLeft size={19} />
              </button>

              <span>{weekLabel}</span>

              <button
                type='button'
                onClick={() => setWeekOffset(value => value + 1)}
                aria-label='Next week'
                disabled={isCurrentWeek}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </motion.div>

          {/* AUTOMATIC OFFLINE MESSAGE */}
          {connectionMessage && !navigator.onLine && (
            <motion.div
              className='analytics-connection-message'
              role='status'
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                padding: '14px 16px',
                marginBottom: '20px',
                borderRadius: '12px',
                borderLeft: '4px solid #D9A441',
                background:
                  activeTheme === 'dark' ? '#44351E' : '#FFF6E5',
                color: activeTheme === 'dark' ? '#F6D99B' : '#805B16'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#D9A441'
                }}
              >
                <WifiOff size={21} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <strong
                  style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 700,
                    marginBottom: '3px'
                  }}
                >
                  You're Offline
                </strong>

                <span
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    lineHeight: 1.5
                  }}
                >
                  Your internet connection is unavailable. You can still view
                  your previously saved analytics data. Fresh data will load
                  when you reconnect.
                </span>
              </div>
            </motion.div>
          )}

          {loading ? (
            <div className='analytics-empty-state'>
              <RefreshCw size={30} className='analytics-loading-icon' />

              <strong>Loading your analytics...</strong>

              <p>
                {isOfflineMode
                  ? 'Loading your saved schedule and daily routine data.'
                  : 'Fetching your schedule and daily routine data.'}
              </p>
            </div>
          ) : loadError ? (
            <div className='analytics-empty-state'>
              <Activity size={30} />

              <strong>Analytics data unavailable</strong>

              <p>{loadError}</p>

              <button
                type='button'
                className='analytics-retry-button'
                onClick={() => fetchAnalyticsData()}
                disabled={isOfflineMode}
              >
                <RefreshCw size={15} />
                {isOfflineMode ? 'Offline' : 'Try again'}
              </button>
            </div>
          ) : (
            <>
              {/* STATISTICS */}
              <section className='analytics-stats-grid'>
                <motion.div
                  className='analytics-stat-card'
                  whileHover={{ y: -5 }}
                >
                  <div className='analytics-stat-icon coral'>
                    <Clock3 size={22} />
                  </div>

                  <span>Total study time</span>

                  <h2>{getHoursLabel(analytics.totalStudyHours)}</h2>

                  <small>This week's study hours</small>
                </motion.div>

                <motion.div
                  className='analytics-stat-card'
                  whileHover={{ y: -5 }}
                >
                  <div className='analytics-stat-icon teal'>
                    <CheckCircle2 size={22} />
                  </div>

                  <span>Activities completed</span>

                  <h2>
                    {analytics.completedActivities}
                    <small> / {analytics.totalActivities}</small>
                  </h2>

                  <small>Based on your planner</small>
                </motion.div>

                <motion.div
                  className='analytics-stat-card'
                  whileHover={{ y: -5 }}
                >
                  <div className='analytics-stat-icon purple'>
                    <Target size={22} />
                  </div>

                  <span>Completion rate</span>

                  <h2>{analytics.completionRate}%</h2>

                  <small>Weekly activity completion</small>
                </motion.div>

                <motion.div
                  className='analytics-stat-card'
                  whileHover={{ y: -5 }}
                >
                  <div className='analytics-stat-icon gold'>
                    <Flame size={22} />
                  </div>

                  <span>Most productive day</span>

                  <h2>
                    {analytics.productiveDay?.studyHours > 0
                      ? analytics.productiveDay.day
                      : '—'}
                  </h2>

                  <small>
                    {analytics.productiveDay?.studyHours > 0
                      ? `${getHoursLabel(
                          analytics.productiveDay.studyHours
                        )} studied`
                      : 'No study sessions recorded'}
                  </small>
                </motion.div>
              </section>

              {/* WEEKLY CHART AND PERFORMANCE */}
              <section className='analytics-main-grid'>
                <motion.div
                  className='analytics-panel weekly-chart-panel'
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className='analytics-panel-heading'>
                    <div>
                      <h3>Weekly Study Hours</h3>
                      <p>Your study activity from Monday to Sunday</p>
                    </div>

                    <div className='analytics-panel-icon'>
                      <BarChart3 size={21} />
                    </div>
                  </div>

                  <div className='weekly-chart'>
                    <div className='chart-y-axis'>
                      {[
                        maxStudyHours,
                        maxStudyHours * 0.75,
                        maxStudyHours * 0.5,
                        maxStudyHours * 0.25,
                        0
                      ].map((value, index) => (
                        <span key={index}>{value.toFixed(1)}h</span>
                      ))}
                    </div>

                    <div className='chart-bars-area'>
                      <div className='chart-grid-lines'>
                        {[0, 1, 2, 3, 4].map(line => (
                          <span key={line} />
                        ))}
                      </div>

                      <div className='chart-bars'>
                        {analytics.dailyData.map((day, index) => (
                          <div className='chart-bar-column' key={day.key}>
                            <div className='chart-bar-value'>
                              {day.studyHours > 0
                                ? `${Number(day.studyHours.toFixed(1))}h`
                                : ''}
                            </div>

                            <div className='chart-bar-track'>
                              <motion.div
                                className={`chart-bar ${
                                  day.key === getLocalDate(new Date())
                                    ? 'today-bar'
                                    : ''
                                }`}
                                initial={{ height: 0 }}
                                animate={{
                                  height: `${
                                    (day.studyHours / maxStudyHours) * 100
                                  }%`
                                }}
                                transition={{
                                  duration: 0.7,
                                  delay: index * 0.07
                                }}
                              />
                            </div>

                            <span className='chart-day-label'>{day.day}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className='chart-footer'>
                    <span>
                      <i /> Study hours
                    </span>

                    <strong>
                      {getHoursLabel(analytics.totalStudyHours)} total
                    </strong>
                  </div>
                </motion.div>

                <motion.div
                  className='analytics-panel performance-panel'
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <div className='analytics-panel-heading'>
                    <div>
                      <h3>Daily Performance</h3>
                      <p>Completed activities each day</p>
                    </div>

                    <Activity size={21} className='panel-heading-icon' />
                  </div>

                  <div className='performance-list'>
                    {analytics.dailyData.map(day => (
                      <div className='performance-row' key={day.key}>
                        <span className='performance-day'>{day.day}</span>

                        <div className='performance-track'>
                          <div
                            className='performance-fill'
                            style={{
                              width: `${day.completionRate}%`
                            }}
                          />
                        </div>

                        <strong>{day.completionRate}%</strong>
                      </div>
                    ))}
                  </div>

                  <div className='performance-summary'>
                    <div>
                      <strong>{analytics.completionRate}%</strong>
                      <span>Weekly average</span>
                    </div>

                    <div className='performance-summary-icon'>
                      <TrendingUp size={23} />
                    </div>
                  </div>
                </motion.div>
              </section>

              {/* CATEGORY BREAKDOWN AND TODAY */}
              <section className='analytics-bottom-grid'>
                <motion.div
                  className='analytics-panel category-panel'
                  whileHover={{ y: -3 }}
                >
                  <div className='analytics-panel-heading'>
                    <div>
                      <h3>Activity Breakdown</h3>
                      <p>How you spend your planned time</p>
                    </div>

                    <CalendarDays size={21} className='panel-heading-icon' />
                  </div>

                  {analytics.categoryTotals.length ? (
                    <div className='category-list'>
                      {analytics.categoryTotals.map(item => {
                        const Icon = item.icon

                        const totalHours = analytics.categoryTotals.reduce(
                          (total, category) => total + category.hours,
                          0
                        )

                        const percentage = totalHours
                          ? Math.round((item.hours / totalHours) * 100)
                          : 0

                        return (
                          <div className='category-item' key={item.category}>
                            <div
                              className='category-icon'
                              style={{
                                color: item.color,
                                background: `${item.color}18`
                              }}
                            >
                              <Icon size={18} />
                            </div>

                            <div className='category-info'>
                              <div className='category-title-row'>
                                <strong>{item.category}</strong>

                                <span>{getHoursLabel(item.hours)}</span>
                              </div>

                              <div className='category-track'>
                                <div
                                  style={{
                                    width: `${percentage}%`,
                                    background: item.color
                                  }}
                                />
                              </div>
                            </div>

                            <small>{percentage}%</small>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className='analytics-empty-state'>
                      <BookOpen size={30} />

                      <strong>No activity data yet</strong>

                      <p>
                        Add activities to your Schedule or Daily Routine to see
                        your breakdown.
                      </p>
                    </div>
                  )}
                </motion.div>

                <motion.div
                  className='analytics-panel today-panel'
                  whileHover={{ y: -3 }}
                >
                  <div className='analytics-panel-heading'>
                    <div>
                      <h3>Today's Overview</h3>
                      <p>Your progress for today</p>
                    </div>

                    <CalendarDays size={21} className='panel-heading-icon' />
                  </div>

                  <div className='today-date'>
                    {new Date().toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>

                  <div className='today-progress'>
                    <div
                      className='today-progress-circle'
                      style={{
                        '--progress':
                          ((todayData?.completionRate || 0) / 100) * 360
                      }}
                    >
                      <div>
                        <strong>{todayData?.completionRate || 0}%</strong>

                        <span>Complete</span>
                      </div>
                    </div>

                    <div className='today-progress-details'>
                      <div>
                        <CheckCircle2 size={17} />

                        <span>Completed</span>

                        <strong>{todayData?.completed || 0}</strong>
                      </div>

                      <div>
                        <CalendarDays size={17} />

                        <span>Planned</span>

                        <strong>{todayData?.totalActivities || 0}</strong>
                      </div>

                      <div>
                        <Clock3 size={17} />

                        <span>Study time</span>

                        <strong>
                          {getHoursLabel(todayData?.studyHours || 0)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className='today-motivation'>
                    <Sparkles size={17} />

                    <span>
                      {todayData?.completionRate === 100 &&
                      todayData?.totalActivities > 0
                        ? 'Amazing! You completed all your planned activities.'
                        : todayData?.completed > 0
                        ? 'Great progress! Keep moving towards your goals.'
                        : 'Every small session counts. Start with one activity today!'}
                    </span>
                  </div>
                </motion.div>
              </section>

              <div className='analytics-note'>
                <Activity size={17} />

                <span>
                  Analytics is calculated from your saved Schedule and Daily
                  Routine data. Study hours are calculated using activity start
                  and end times.
                  {isOfflineMode &&
                    ' Currently showing your saved offline data.'}
                </span>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default Analytics
