import { useCallback, useEffect, useMemo, useState } from 'react'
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
  RefreshCw
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import API from '../../services/api'
import '../../styles/Analytics.css'

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const parseDate = value => {
  if (!value) return null

  if (value instanceof Date) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }

  const parts = String(value).slice(0, 10).split('-')
  if (parts.length !== 3) return null

  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  )

  return Number.isNaN(date.getTime()) ? null : date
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

// Supports common API response formats.
const extractArray = response => {
  const body = response?.data

  if (Array.isArray(body)) return body

  const possibleKeys = [
    'data',
    'schedule',
    'schedules',
    'routines',
    'dailyRoutines',
    'items'
  ]

  for (const key of possibleKeys) {
    if (Array.isArray(body?.[key])) return body[key]
  }

  for (const key of possibleKeys) {
    if (Array.isArray(body?.data?.[key])) return body.data[key]
  }

  return []
}

const getDuration = item => {
  const start = item.startTime || item.start || item.from
  const end = item.endTime || item.end || item.to

  if (!start || !end) {
    return Number(item.duration || item.durationMinutes || 0) / 60
  }

  const toMinutes = time => {
    const [hours, minutes] = String(time).split(':').map(Number)
    return hours * 60 + (minutes || 0)
  }

  const difference = toMinutes(end) - toMinutes(start)
  return difference > 0 ? difference / 60 : 0
}

const getCategory = item => {
  const category = String(
    item.category || item.type || item.activityType || 'Other'
  ).toLowerCase()

  if (category.includes('study') || category.includes('learn')) return 'Study'
  if (category.includes('exercise') || category.includes('health'))
    return 'Exercise'
  if (category.includes('break')) return 'Break'
  if (category.includes('sleep')) return 'Sleep'
  if (category.includes('meal') || category.includes('food')) return 'Meals'
  if (category.includes('personal')) return 'Personal'

  return 'Other'
}

const getDateValue = item =>
  item.date || item.activityDate || item.startDate || item.day || ''

const getRepeatDays = item =>
  item.days || item.repeatDays || item.selectedDays || item.weekdays || []

const occursOnDate = (item, date) => {
  const dateKey = getLocalDate(date)

  // Daily Routine uses selected weekday numbers (Sunday = 0).
  if (item.source === 'routine') {
    const days = getRepeatDays(item)

    if (!Array.isArray(days) || !days.length) return false

    return days.some(day => {
      const value = String(day).toLowerCase()
      const dayNames = [
        'sunday',
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday'
      ]

      return (
        Number(day) === date.getDay() ||
        value === dayNames[date.getDay()] ||
        value.slice(0, 3) === dayNames[date.getDay()].slice(0, 3)
      )
    })
  }

  const itemDate = parseDate(getDateValue(item))
  const repeat = String(item.repeat || item.repeatType || 'Once').toLowerCase()

  if (repeat === 'daily') return true

  if (repeat === 'weekly') {
    const days = getRepeatDays(item)

    if (Array.isArray(days) && days.length) {
      const dayNames = [
        'sunday',
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday'
      ]

      return days.some(day => {
        const value = String(day).toLowerCase()

        return (
          value === dayNames[date.getDay()] ||
          value.slice(0, 3) === dayNames[date.getDay()].slice(0, 3) ||
          Number(day) === date.getDay()
        )
      })
    }

    return itemDate ? itemDate.getDay() === date.getDay() : false
  }

  return getDateValue(item).slice(0, 10) === dateKey
}

const isCompleted = (item, date) => {
  const dateKey = getLocalDate(date)
  const completedDates = item.completedDates || item.completedOn || []

  if (Array.isArray(completedDates) && completedDates.includes(dateKey)) {
    return true
  }

  if (
    completedDates &&
    typeof completedDates === 'object' &&
    completedDates[dateKey]
  ) {
    return true
  }

  return item.completed === true || item.isCompleted === true
}

const getHoursLabel = hours => {
  if (!hours) return '0 min'
  if (hours < 1) return `${Math.round(hours * 60)} min`
  return `${Number(hours.toFixed(1))} hrs`
}

const categoryConfig = {
  Study: { icon: BookOpen, color: '#E97860' },
  Exercise: { icon: Dumbbell, color: '#168F83' },
  Break: { icon: Coffee, color: '#D9A441' },
  Sleep: { icon: Moon, color: '#8D83CB' },
  Meals: { icon: Coffee, color: '#D98A57' },
  Personal: { icon: BriefcaseBusiness, color: '#5598C6' },
  Other: { icon: Activity, color: '#9295A3' }
}

const Analytics = () => {
  const { activeTheme } = useTheme()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [weekOffset, setWeekOffset] = useState(0)

  const [schedule, setSchedule] = useState([])
  const [routines, setRoutines] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const fetchAnalyticsData = useCallback(async () => {
    setLoading(true)
    setLoadError('')

    try {
      const [scheduleResponse, routineResponse] = await Promise.all([
        API.get('/schedule'),
        API.get('/daily-routines')
      ])

      setSchedule(extractArray(scheduleResponse))
      setRoutines(extractArray(routineResponse))
    } catch (error) {
      console.error('Analytics data loading error:', error)

      setLoadError(
        error.response?.data?.message ||
          'Unable to load your analytics data. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalyticsData()
  }, [fetchAnalyticsData])

  const weekDates = useMemo(() => {
    const current = new Date()
    current.setDate(current.getDate() + weekOffset * 7)
    return getWeekDates(current)
  }, [weekOffset])

  const analytics = useMemo(() => {
    const allItems = [
      ...schedule.map(item => ({ ...item, source: 'schedule' })),
      ...routines.map(item => ({ ...item, source: 'routine' }))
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
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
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
          return (
            total +
            allItems
              .filter(
                item =>
                  occursOnDate(item, date) && getCategory(item) === category
              )
              .reduce((sum, item) => sum + getDuration(item), 0)
          )
        }, 0)

        return { category, hours, ...categoryConfig[category] }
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
      return (
        total +
        allItems
          .filter(
            item => occursOnDate(item, date) && getCategory(item) === 'Study'
          )
          .reduce((sum, item) => sum + getDuration(item), 0)
      )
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
        <DashboardNavbar
          setSidebarOpen={setSidebarOpen}
          studentName='Student'
        />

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
                onClick={() => setWeekOffset(value => value - 1)}
                aria-label='Previous week'
              >
                <ChevronLeft size={19} />
              </button>

              <span>{weekLabel}</span>

              <button
                onClick={() => setWeekOffset(value => value + 1)}
                aria-label='Next week'
                disabled={isCurrentWeek}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </motion.div>

          {loading ? (
            <div className='analytics-empty-state'>
              <RefreshCw size={30} className='analytics-loading-icon' />
              <strong>Loading your analytics...</strong>
              <p>Fetching your schedule and daily routine data.</p>
            </div>
          ) : loadError ? (
            <div className='analytics-empty-state'>
              <Activity size={30} />
              <strong>Analytics data unavailable</strong>
              <p>{loadError}</p>
              <button
                className='analytics-retry-button'
                onClick={fetchAnalyticsData}
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : (
            <>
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
                            style={{ width: `${day.completionRate}%` }}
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
                  Routine data fetched securely from your account. Study hours
                  are calculated using activity start and end times.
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
