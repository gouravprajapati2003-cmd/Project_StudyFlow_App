import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  BookOpen,
  Clock3,
  CheckCircle2,
  TrendingUp,
  CalendarClock,
  CircleCheck,
  // Play,
  // Atom,
  ClipboardList,
  Flag,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  X,
  Sun,
 // Moon,
  Coffee,
  Dumbbell,
  Utensils,
  UserRound,
  BedDouble,
  CircleHelp,
 // Check,
  ListTodo
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import API from '../../services/api'

// Get local date without UTC timezone conversion.
const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatDate = date => {
  if (!date) return 'No due date'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return 'No due date'

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  })
}

const formatTime = time => {
  if (!time) return '--:--'

  const [hours, minutes] = time.split(':').map(Number)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time

  const period = hours >= 12 ? 'PM' : 'AM'
  const formattedHour = hours % 12 || 12

  return `${String(formattedHour).padStart(2, '0')}:${String(minutes).padStart(
    2,
    '0'
  )} ${period}`
}

const getDuration = (startTime, endTime) => {
  if (!startTime || !endTime) return 'Time not set'

  const [startHour, startMinute] = startTime.split(':').map(Number)
  const [endHour, endMinute] = endTime.split(':').map(Number)

  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute)

  if (minutes < 0) minutes += 24 * 60

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours && remainingMinutes) {
    return `${hours}h ${remainingMinutes}m`
  }

  if (hours) return `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`

  return `${remainingMinutes} min`
}

const getScheduleStatus = item => {
  if (item.completed) {
    return {
      label: 'Completed',
      className: 'completed-status',
      cardClass: 'schedule-completed'
    }
  }

  const now = new Date()
  const today = getLocalDate()
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`

  if (item.occurrenceDate && item.occurrenceDate < today) {
    return {
      label: 'Missed',
      className: 'upcoming-status',
      cardClass: 'schedule-upcoming'
    }
  }

  if (currentTime >= item.startTime && currentTime <= item.endTime) {
    return {
      label: 'In Progress',
      className: 'current-status',
      cardClass: 'schedule-current'
    }
  }

  if (currentTime > item.endTime) {
    return {
      label: 'Missed',
      className: 'upcoming-status',
      cardClass: 'schedule-upcoming'
    }
  }

  return {
    label: 'Upcoming',
    className: 'upcoming-status',
    cardClass: 'schedule-upcoming'
  }
}

const getCategoryIcon = category => {
  const icons = {
    Study: BookOpen,
    Morning: Sun,
    Health: Dumbbell,
    Meals: Utensils,
    Break: Coffee,
    Personal: UserRound,
    Sleep: BedDouble,
    Exercise: Dumbbell,
    Other: CircleHelp
  }

  return icons[category] || BookOpen
}

const getCategoryColor = category => {
  const colors = {
    Study: 'coral-icon',
    Morning: 'peach-icon',
    Health: 'teal-icon',
    Meals: 'peach-icon',
    Break: 'teal-icon',
    Personal: 'coral-icon',
    Sleep: 'teal-icon',
    Exercise: 'teal-icon',
    Other: 'peach-icon'
  }

  return colors[category] || 'coral-icon'
}

const getPriorityClass = priority => {
  const classes = {
    High: 'priority-high',
    Medium: 'priority-medium',
    Low: 'priority-low'
  }

  return classes[priority] || 'priority-medium'
}

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  // Prevent duplicate API requests.
  const requestInFlightRef = useRef(false)

  // Track the last dashboard API request.
  const lastRequestAtRef = useRef(0)

  const today = getLocalDate()

  const currentDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  const currentHour = new Date().getHours()

  const greeting =
    currentHour < 12
      ? 'Good Morning'
      : currentHour < 17
      ? 'Good Afternoon'
      : 'Good Evening'

  const studentName = localStorage.getItem('userName') || 'Student'

  // FETCH DASHBOARD DATA
  const fetchDashboardData = useCallback(
    async (showLoader = true, force = false) => {
      // Stop if another request is already running.
      if (requestInFlightRef.current) {
        return
      }

      const now = Date.now()

      // Prevent repeated automatic requests within 30 seconds.
      if (!force && now - lastRequestAtRef.current < 30 * 1000) {
        return
      }

      requestInFlightRef.current = true
      lastRequestAtRef.current = now

      try {
        if (showLoader) {
          setLoading(true)
        } else {
          setRefreshing(true)
        }

        setError('')

        const response = await API.get('/dashboard/overview', {
          params: {
            date: today
          }
        })

        if (!response.data?.success) {
          throw new Error(
            response.data?.message || 'Unable to load dashboard data'
          )
        }

        setDashboardData(response.data)
        setModalOpen(false)
      } catch (err) {
        const message =
          err.response?.data?.message ||
          err.message ||
          'Unable to load dashboard data. Please try again.'

        setError(message)
        setModalOpen(true)
      } finally {
        requestInFlightRef.current = false
        setLoading(false)
        setRefreshing(false)
      }
    },
    [today]
  )

  // INITIAL LOAD + WINDOW FOCUS
  useEffect(() => {
    // Initial request bypasses the cooldown.
    fetchDashboardData(true, true)

    const handleFocus = () => {
      // Automatic focus request follows the 30-second cooldown.
      fetchDashboardData(false, false)
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [fetchDashboardData])

  // DASHBOARD DATA
  const stats = dashboardData?.stats || {}
  const todayData = dashboardData?.today || {}

  const subjectsCount = stats.totalSubjects ?? 0
  const studyHours = stats.studyHours ?? 0
  const completedTasks = stats.completedTasks ?? 0
  const productivity = stats.productivity ?? 0

  const todaySchedule = todayData.schedule || []
  const todayRoutines = todayData.routines || []
  const upcomingTasks = dashboardData?.upcomingTasks || []
  const weeklyStudyData = dashboardData?.weeklyStudy?.data || []

  const weeklyTotal = dashboardData?.weeklyStudy?.totalHours ?? 0

  const mostProductiveDay = weeklyStudyData.reduce(
    (best, day) => (day.hours > best.hours ? day : best),
    { day: '--', hours: 0 }
  )

  const totalTodayActivities =
    (todayData.totalTasks || 0) +
    (todayData.totalSchedule || 0) +
    (todayData.totalRoutines || 0)

  const completedTodayActivities =
    (todayData.completedTasks || 0) +
    (todayData.completedSchedule || 0) +
    (todayData.completedRoutines || 0)

  // SCHEDULE / ROUTINE CARD
  const renderScheduleCard = (item, index, isRoutine = false) => {
    const Icon = getCategoryIcon(item.category)

    const status = isRoutine
      ? {
          label: item.completed ? 'Completed' : 'Routine',
          className: item.completed ? 'completed-status' : 'upcoming-status',
          cardClass: item.completed ? 'schedule-completed' : 'schedule-upcoming'
        }
      : getScheduleStatus(item)

    return (
      <motion.div
        key={`${isRoutine ? 'routine' : 'schedule'}-${item._id || index}`}
        className={`schedule-card ${status.cardClass}`}
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2 }}
      >
        <div className='schedule-time'>
          <strong>{formatTime(item.startTime)}</strong>
          <span>{formatTime(item.endTime)}</span>
        </div>

        <div className='schedule-timeline'>
          <div className='schedule-timeline-dot'>
            {item.completed ? <CircleCheck size={17} /> : <Icon size={16} />}
          </div>

          {index !==
            (isRoutine
              ? todayRoutines.length - 1
              : todaySchedule.length - 1) && (
            <div className='schedule-timeline-line' />
          )}
        </div>

        <div className='schedule-details'>
          <div
            className={`schedule-subject-icon ${getCategoryColor(
              item.category
            )}`}
          >
            <Icon size={21} />
          </div>

          <div className='schedule-info'>
            <h3>{item.title}</h3>

            <p>
              {isRoutine
                ? item.description || item.category
                : item.subject || item.category}
            </p>

            <div className='schedule-meta'>
              <span>
                <Clock3 size={13} />
                {getDuration(item.startTime, item.endTime)}
              </span>

              <span className={`schedule-status ${status.className}`}>
                {status.label}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <div className='dashboard-layout'>
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='dashboard-content'>
          {/* WELCOME SECTION */}
          <motion.section
            className='dashboard-welcome'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div>
              <span className='dashboard-greeting'>STUDENT DASHBOARD</span>

              <h1>
                {greeting}, {studentName}! 👋
              </h1>

              <p>Let's make today productive and achieve your goals.</p>

              <div className='dashboard-date'>
                <CalendarDays size={16} />
                <span>{currentDate}</span>
              </div>
            </div>
          </motion.section>

          {/* LOADING STATE */}
          {loading && !dashboardData ? (
            <div className='dashboard-placeholder'>
              <RefreshCw size={24} className='dashboard-loading-icon' />
              <h2>Loading your dashboard...</h2>
              <p>Getting your latest study progress and activities.</p>
            </div>
          ) : (
            <>
              {/* STATISTICS SECTION */}
              <motion.section
                className='dashboard-stats-section'
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <div className='dashboard-section-heading'>
                  <div>
                    <span>YOUR PERFORMANCE</span>
                    <h2>Learning Overview</h2>
                  </div>

                  <button
                    type='button'
                    className='dashboard-refresh-btn'
                    onClick={() => fetchDashboardData(false, true)}
                    disabled={refreshing}
                    title='Refresh dashboard'
                  >
                    <RefreshCw
                      size={16}
                      className={refreshing ? 'refresh-spinning' : ''}
                    />

                    <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
                  </button>
                </div>

                <div className='dashboard-stats-grid'>
                  {/* TOTAL SUBJECTS */}
                  <motion.div
                    className='dashboard-stat-card stat-coral'
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className='dashboard-stat-top'>
                      <div className='dashboard-stat-icon'>
                        <BookOpen size={21} />
                      </div>

                      <span className='dashboard-stat-tag'>Subjects</span>
                    </div>

                    <h3>{String(subjectsCount).padStart(2, '0')}</h3>
                    <p>Total Subjects</p>

                    <div className='dashboard-stat-footer'>
                      <span>
                        {stats.completedChapters || 0} /{' '}
                        {stats.totalChapters || 0} chapters completed
                      </span>
                    </div>
                  </motion.div>

                  {/* STUDY HOURS */}
                  <motion.div
                    className='dashboard-stat-card stat-teal'
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className='dashboard-stat-top'>
                      <div className='dashboard-stat-icon'>
                        <Clock3 size={21} />
                      </div>

                      <span className='dashboard-stat-tag'>This Week</span>
                    </div>

                    <h3>
                      {studyHours} <small>hrs</small>
                    </h3>

                    <p>Total Study Hours</p>

                    <div className='dashboard-stat-footer'>
                      <span>Build your consistency</span>
                    </div>
                  </motion.div>

                  {/* COMPLETED TASKS */}
                  <motion.div
                    className='dashboard-stat-card stat-peach'
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className='dashboard-stat-top'>
                      <div className='dashboard-stat-icon'>
                        <CheckCircle2 size={21} />
                      </div>

                      <span className='dashboard-stat-tag'>Tasks</span>
                    </div>

                    <h3>{completedTasks}</h3>
                    <p>Completed Tasks</p>

                    <div className='dashboard-stat-footer'>
                      <span>
                        {stats.pendingTasks || 0} pending ·{' '}
                        {stats.overdueTasks || 0} overdue
                      </span>
                    </div>
                  </motion.div>

                  {/* PRODUCTIVITY */}
                  <motion.div
                    className='dashboard-stat-card stat-pink'
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className='dashboard-stat-top'>
                      <div className='dashboard-stat-icon'>
                        <TrendingUp size={21} />
                      </div>

                      <span className='dashboard-stat-tag'>Today</span>
                    </div>

                    <h3>
                      {productivity}
                      <small>%</small>
                    </h3>

                    <p>Productivity Score</p>

                    <div className='dashboard-stat-footer'>
                      <span>Stay focused and improve</span>
                    </div>
                  </motion.div>
                </div>
              </motion.section>

              {/* TODAY'S SCHEDULE */}
              <motion.section
                className='dashboard-schedule-section'
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.35 }}
              >
                <div className='dashboard-section-heading'>
                  <div>
                    <span>YOUR DAILY PLAN</span>
                    <h2>Today's Schedule</h2>
                  </div>

                  <div className='schedule-count'>
                    <CalendarClock size={16} />

                    <span>
                      {todaySchedule.length}{' '}
                      {todaySchedule.length === 1 ? 'Session' : 'Sessions'}
                    </span>
                  </div>
                </div>

                <div className='dashboard-schedule-list'>
                  {todaySchedule.length > 0 ? (
                    todaySchedule.map((item, index) =>
                      renderScheduleCard(item, index)
                    )
                  ) : (
                    <div className='dashboard-empty-state'>
                      <CalendarDays size={28} />
                      <h3>No schedule for today</h3>
                      <p>Add a study session to organize your day.</p>
                    </div>
                  )}
                </div>
              </motion.section>

              {/* DAILY ROUTINE */}
              <motion.section
                className='dashboard-schedule-section'
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                <div className='dashboard-section-heading'>
                  <div>
                    <span>YOUR DAILY HABITS</span>
                    <h2>Today's Routine</h2>
                  </div>

                  <div className='schedule-count'>
                    <CheckCircle2 size={16} />

                    <span>
                      {todayData.completedRoutines || 0}/{todayRoutines.length}{' '}
                      Done
                    </span>
                  </div>
                </div>

                <div className='dashboard-schedule-list'>
                  {todayRoutines.length > 0 ? (
                    todayRoutines.map((item, index) =>
                      renderScheduleCard(item, index, true)
                    )
                  ) : (
                    <div className='dashboard-empty-state'>
                      <ListTodo size={28} />
                      <h3>No routine scheduled today</h3>
                      <p>Your daily routines will appear here.</p>
                    </div>
                  )}
                </div>
              </motion.section>

              {/* UPCOMING TASKS */}
              <motion.section
                className='dashboard-tasks-section'
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                <div className='dashboard-section-heading'>
                  <div>
                    <span>STAY ORGANIZED</span>
                    <h2>Upcoming Tasks</h2>
                  </div>

                  <div className='tasks-total'>
                    <ClipboardList size={16} />

                    <span>
                      {upcomingTasks.length}{' '}
                      {upcomingTasks.length === 1 ? 'Task' : 'Tasks'}
                    </span>
                  </div>
                </div>

                <div className='dashboard-tasks-grid'>
                  {upcomingTasks.length > 0 ? (
                    upcomingTasks.map((task, index) => (
                      <motion.div
                        key={task._id || index}
                        className={`dashboard-task-card task-${(
                          task.priority || 'medium'
                        ).toLowerCase()}`}
                        whileHover={{ y: -5 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className='task-card-top'>
                          <div className='task-icon task-icon-coral'>
                            <BookOpen size={20} />
                          </div>

                          <span
                            className={`task-priority ${getPriorityClass(
                              task.priority
                            )}`}
                          >
                            <Flag size={12} />
                            {task.priority || 'Medium'} Priority
                          </span>
                        </div>

                        <h3>{task.title}</h3>

                        <p>
                          {task.description ||
                            task.subject ||
                            'No description added.'}
                        </p>

                        <div className='task-card-footer'>
                          <div>
                            <Clock3 size={14} />
                            <span>Due: {formatDate(task.dueDate)}</span>
                          </div>

                          <ArrowUpRight size={18} />
                        </div>

                        <div className='task-subject-label'>
                          {task.subject} · {task.status}
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className='dashboard-empty-state dashboard-task-empty'>
                      <CheckCircle2 size={28} />
                      <h3>You're all caught up!</h3>
                      <p>No pending tasks. Enjoy your productive day.</p>
                    </div>
                  )}
                </div>
              </motion.section>

              {/* WEEKLY STUDY ANALYTICS */}
              <motion.section
                className='weekly-analytics glass-card'
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
              >
                <div className='weekly-analytics-header'>
                  <div>
                    <span className='section-eyebrow'>YOUR PERFORMANCE</span>
                    <h2>Weekly Study Analytics</h2>
                    <p>Track your learning consistency throughout the week.</p>
                  </div>

                  <div className='weekly-total'>
                    <span>Total Study Time</span>
                    <strong>{weeklyTotal} hrs</strong>
                  </div>
                </div>

                <div className='weekly-chart'>
                  {weeklyStudyData.length > 0 ? (
                    <ResponsiveContainer width='100%' height='100%'>
                      <BarChart
                        data={weeklyStudyData}
                        margin={{ top: 15, right: 10, left: -15, bottom: 5 }}
                      >
                        <CartesianGrid
                          strokeDasharray='3 3'
                          vertical={false}
                          stroke='var(--border-color)'
                        />

                        <XAxis
                          dataKey='day'
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                        />

                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                          unit='h'
                          allowDecimals
                        />

                        <Tooltip
                          cursor={{
                            fill: 'var(--soft-bg)',
                            opacity: 0.5
                          }}
                          contentStyle={{
                            background: 'var(--card-bg)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '12px',
                            color: 'var(--text-color)'
                          }}
                          formatter={value => [`${value} hours`, 'Study Time']}
                        />

                        <Bar
                          dataKey='hours'
                          fill='#E97860'
                          radius={[8, 8, 0, 0]}
                          maxBarSize={42}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className='dashboard-empty-state'>
                      <TrendingUp size={28} />
                      <h3>No study data available</h3>
                      <p>Your weekly study chart will appear here.</p>
                    </div>
                  )}
                </div>

                <div className='weekly-insight'>
                  <div className='weekly-insight-icon'>
                    <TrendingUp size={20} />
                  </div>

                  <div>
                    <strong>
                      Most Productive Day: {mostProductiveDay.day}
                    </strong>

                    <p>
                      {mostProductiveDay.hours > 0
                        ? `You studied for ${mostProductiveDay.hours} hours on your most productive day.`
                        : 'Start adding study sessions to track your progress.'}
                    </p>
                  </div>
                </div>
              </motion.section>

              {/* TODAY'S PROGRESS */}
              <motion.section
                className='dashboard-placeholder dashboard-today-progress'
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.65 }}
              >
                <div className='dashboard-section-heading'>
                  <div>
                    <span>YOUR DAILY PROGRESS</span>
                    <h2>Today's Activity Summary</h2>
                  </div>
                </div>

                <div className='dashboard-progress-summary'>
                  <div>
                    <strong>{completedTodayActivities}</strong>
                    <span>Completed</span>
                  </div>

                  <div>
                    <strong>{totalTodayActivities}</strong>
                    <span>Total Activities</span>
                  </div>

                  <div>
                    <strong>
                      {totalTodayActivities > 0
                        ? Math.round(
                            (completedTodayActivities / totalTodayActivities) *
                              100
                          )
                        : 0}
                      %
                    </strong>

                    <span>Completion</span>
                  </div>
                </div>
              </motion.section>
            </>
          )}
        </main>
      </div>

      {/* ERROR MODAL */}
      {modalOpen && (
        <div
          className='dashboard-modal-overlay'
          onClick={() => setModalOpen(false)}
        >
          <motion.div
            className='dashboard-error-modal'
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            onClick={event => event.stopPropagation()}
          >
            <button
              type='button'
              className='dashboard-modal-close'
              onClick={() => setModalOpen(false)}
              aria-label='Close modal'
            >
              <X size={18} />
            </button>

            <div className='dashboard-modal-icon'>
              <AlertCircle size={27} />
            </div>

            <h3>Unable to Load Dashboard</h3>
            <p>{error}</p>

            <button
              type='button'
              className='dashboard-modal-retry'
              onClick={() => fetchDashboardData(true, true)}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
