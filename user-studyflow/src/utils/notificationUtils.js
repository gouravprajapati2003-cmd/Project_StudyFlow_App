import API from '../services/api'

export const STATE_KEY = 'studyflow_notification_state'

const CACHE_DURATION = 30 * 1000
const RATE_LIMIT_DURATION = 30 * 1000

// Account-wise cache and request management
const notificationCache = new Map()
const notificationRequests = new Map()
const rateLimitUntil = new Map()
const lastRateLimitError = new Map()

// --------------------------------------------------
// ACCOUNT HELPERS
// --------------------------------------------------

const getAccountKey = () => {
  try {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}')

    const accountId = userData?._id || userData?.id || userData?.userId

    if (accountId) {
      return String(accountId)
    }

    // Fallback for sessions where userData has no ID.
    const token = localStorage.getItem('userToken')

    if (token) {
      let hash = 0

      for (let i = 0; i < token.length; i++) {
        hash = (hash * 31 + token.charCodeAt(i)) | 0
      }

      return `token-${Math.abs(hash)}`
    }

    return 'guest'
  } catch {
    return 'guest'
  }
}

const getStateStorageKey = () => {
  return `${STATE_KEY}:${getAccountKey()}`
}

// --------------------------------------------------
// NOTIFICATION CACHE
// --------------------------------------------------

export const invalidateGeneratedNotificationsCache = () => {
  notificationCache.clear()
}

// --------------------------------------------------
// NOTIFICATION STATE
// --------------------------------------------------

const normalizeNotificationState = state => ({
  readIds: Array.isArray(state?.readIds) ? state.readIds.map(String) : [],

  deletedIds: Array.isArray(state?.deletedIds)
    ? state.deletedIds.map(String)
    : []
})

export const readNotificationState = () => {
  try {
    const key = getStateStorageKey()
    const value = JSON.parse(localStorage.getItem(key) || '{}')

    return normalizeNotificationState(value)
  } catch {
    return {
      readIds: [],
      deletedIds: []
    }
  }
}

export const saveNotificationState = state => {
  const normalizedState = normalizeNotificationState(state)

  try {
    localStorage.setItem(getStateStorageKey(), JSON.stringify(normalizedState))

    window.dispatchEvent(new Event('studyflow-notifications-updated'))
  } catch (error) {
    console.error('Unable to save notification state:', error)
  }
}

// --------------------------------------------------
// RESPONSE HELPERS
// --------------------------------------------------

const extractArray = (response, keys = []) => {
  const body = response?.data ?? response

  if (Array.isArray(body)) {
    return body
  }

  if (!body || typeof body !== 'object') {
    return []
  }

  for (const key of keys) {
    if (Array.isArray(body[key])) {
      return body[key]
    }
  }

  const nestedData = body.data

  if (Array.isArray(nestedData)) {
    return nestedData
  }

  if (nestedData && typeof nestedData === 'object') {
    for (const key of keys) {
      if (Array.isArray(nestedData[key])) {
        return nestedData[key]
      }
    }
  }

  return []
}

const getId = item => {
  const id = item?._id || item?.id

  return id ? String(id) : ''
}

// --------------------------------------------------
// DATE AND TIME HELPERS
// --------------------------------------------------

export const getLocalDate = (date = new Date()) => {
  const safeDate = date instanceof Date ? date : new Date(date || Date.now())

  if (Number.isNaN(safeDate.getTime())) {
    return getLocalDate(new Date())
  }

  const year = safeDate.getFullYear()
  const month = String(safeDate.getMonth() + 1).padStart(2, '0')
  const day = String(safeDate.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getDateKey = value => {
  if (!value) return ''

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : getLocalDate(value)
  }

  const dateString = String(value).trim()

  // Preserve date-only values without timezone conversion.
  const dateOnlyMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/)

  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch
    const date = new Date(Number(year), Number(month) - 1, Number(day))

    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return ''
    }

    return `${year}-${month}-${day}`
  }

  const parsedDate = new Date(dateString)

  return Number.isNaN(parsedDate.getTime()) ? '' : getLocalDate(parsedDate)
}

const formatDate = value => {
  const dateKey = getDateKey(value)

  if (!dateKey) return ''

  const [year, month, day] = dateKey.split('-').map(Number)

  const date = new Date(year, month - 1, day)

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  })
}

export const formatTime = value => {
  if (!value) return ''

  const match = String(value)
    .trim()
    .match(/^([01]?\d|2[0-3]):([0-5]\d)$/)

  if (!match) return ''

  const hours = Number(match[1])
  const minutes = Number(match[2])

  const date = new Date()
  date.setHours(hours, minutes, 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit'
  })
}

const getWeekdayNumber = day => {
  if (typeof day === 'number') {
    return day >= 0 && day <= 6 ? day : -1
  }

  if (typeof day === 'string' && day.trim() !== '') {
    const normalizedDay = day.trim().toLowerCase()

    if (/^\d+$/.test(normalizedDay)) {
      const number = Number(normalizedDay)
      return number >= 0 && number <= 6 ? number : -1
    }

    const names = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

    return names.indexOf(normalizedDay.slice(0, 3))
  }

  return -1
}

const normalizeDays = days => {
  if (!Array.isArray(days)) return []

  return days.map(getWeekdayNumber).filter(day => day >= 0)
}

// --------------------------------------------------
// REPEAT HELPERS
// --------------------------------------------------

const happensToday = (item, todayKey, weekday) => {
  const date = getDateKey(item?.date || item?.activityDate || item?.startDate)

  const repeat = String(item?.repeat || 'Never')
    .trim()
    .toLowerCase()

  const days = normalizeDays(
    item?.days || item?.repeatDays || item?.selectedDays
  )

  // One-time activity
  if (repeat !== 'daily' && repeat !== 'weekly') {
    return date === todayKey
  }

  // Recurring activities should not appear before their start date.
  if (date && date > todayKey) {
    return false
  }

  if (repeat === 'daily') {
    return true
  }

  if (repeat === 'weekly') {
    return days.includes(weekday)
  }

  return false
}

// --------------------------------------------------
// COMPLETION HELPERS
// --------------------------------------------------

const isCompletedToday = (item, todayKey) => {
  if (item?.completed === true || item?.isCompleted === true) {
    return true
  }

  const completedDates = Array.isArray(item?.completedDates)
    ? item.completedDates
    : []

  return completedDates.some(date => getDateKey(date) === todayKey)
}

// --------------------------------------------------
// NOTIFICATION GENERATION
// --------------------------------------------------

const generateNotificationsFromResponses = (
  taskResponse,
  scheduleResponse,
  routineResponse
) => {
  const tasks = extractArray(taskResponse, ['tasks', 'items'])

  const schedules = extractArray(scheduleResponse, [
    'schedule',
    'schedules',
    'items'
  ])

  const routines = extractArray(routineResponse, [
    'routines',
    'dailyRoutines',
    'items'
  ])

  const today = new Date()
  const todayKey = getLocalDate(today)
  const weekday = today.getDay()

  const notifications = []

  // ----------------------------------------------
  // TASK DEADLINES
  // ----------------------------------------------

  tasks.forEach(task => {
    if (!task || typeof task !== 'object') return
    if (!getId(task)) return

    if (
      task.status === 'Completed' ||
      task.completed === true ||
      task.isCompleted === true ||
      !task.dueDate
    ) {
      return
    }

    const dueDate = getDateKey(task.dueDate)

    if (!dueDate) return

    const dueDateObject = new Date(`${dueDate}T00:00:00`)

    const todayObject = new Date(`${todayKey}T00:00:00`)

    const daysAway = Math.round((dueDateObject - todayObject) / 86400000)

    // Show overdue tasks and upcoming tasks within 3 days.
    if (daysAway > 3) return

    notifications.push({
      id: `task-${getId(task)}`,
      type: 'task',

      title:
        daysAway < 0
          ? 'Task is overdue'
          : daysAway === 0
          ? 'Task due today'
          : 'Task deadline coming up',

      message: `${task.title || 'Untitled task'} · ${
        task.subject || 'Personal task'
      }`,

      detail: `Due ${formatDate(dueDate)}${
        task.priority ? ` · ${task.priority} priority` : ''
      }`,

      date: dueDate,
      time: '09:00',
      priority: task.priority || 'Medium',
      source: 'My Tasks'
    })
  })

  // ----------------------------------------------
  // SCHEDULE ACTIVITIES
  // ----------------------------------------------

  schedules.forEach(activity => {
    if (!activity || typeof activity !== 'object') return
    if (!getId(activity)) return

    if (!happensToday(activity, todayKey, weekday)) {
      return
    }

    if (isCompletedToday(activity, todayKey)) {
      return
    }

    const startTime =
      activity.startTime || activity.start || activity.from || ''

    notifications.push({
      id: `schedule-${getId(activity)}`,
      type: 'schedule',

      title: 'Scheduled activity',

      message:
        activity.title || activity.activity || activity.name || 'Study session',

      detail: `${activity.subject ? `${activity.subject} · ` : ''}${
        formatTime(startTime) || 'Today'
      }`,

      date: todayKey,
      time: startTime || '23:59',
      priority: 'Medium',
      source: 'My Schedule'
    })
  })

  // ----------------------------------------------
  // DAILY ROUTINE
  // ----------------------------------------------

  routines.forEach(routine => {
    if (!routine || typeof routine !== 'object') return
    if (!getId(routine)) return

    const days = normalizeDays(routine.days)

    // Empty days means the routine is scheduled every day.
    if (days.length > 0 && !days.includes(weekday)) {
      return
    }

    if (isCompletedToday(routine, todayKey)) {
      return
    }

    const startTime = routine.startTime || ''

    notifications.push({
      id: `routine-${getId(routine)}`,
      type: 'routine',

      title: 'Daily routine reminder',

      message: routine.title || 'Routine activity',

      detail: `${routine.category || 'Personal'} · ${
        formatTime(startTime) || 'Today'
      }`,

      date: todayKey,
      time: startTime || '23:59',
      priority: 'Low',
      source: 'Daily Routine'
    })
  })

  return notifications.sort((a, b) => {
    return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  })
}

// --------------------------------------------------
// FETCH GENERATED NOTIFICATIONS
// --------------------------------------------------

export const fetchGeneratedNotifications = async ({ force = false } = {}) => {
  const now = Date.now()
  const accountKey = getAccountKey()

  const cachedEntry = notificationCache.get(accountKey)

  // Reuse recently fetched notifications for this account.
  if (!force && cachedEntry && now - cachedEntry.time < CACHE_DURATION) {
    return [...cachedEntry.data]
  }

  // Avoid duplicate requests for the same account.
  const existingRequest = notificationRequests.get(accountKey)

  if (existingRequest) {
    return existingRequest
  }

  // Respect API rate limits for this account.
  const blockedUntil = rateLimitUntil.get(accountKey) || 0

  if (now < blockedUntil) {
    if (cachedEntry) {
      return [...cachedEntry.data]
    }

    throw (
      lastRateLimitError.get(accountKey) ||
      new Error('API rate limit temporarily active')
    )
  }

  const request = Promise.all([
    API.get('/tasks'),
    API.get('/schedule'),
    API.get('/daily-routines')
  ])
    .then(([taskResponse, scheduleResponse, routineResponse]) => {
      const generated = generateNotificationsFromResponses(
        taskResponse,
        scheduleResponse,
        routineResponse
      )

      notificationCache.set(accountKey, {
        data: generated,
        time: Date.now()
      })

      rateLimitUntil.delete(accountKey)
      lastRateLimitError.delete(accountKey)

      return [...generated]
    })
    .catch(error => {
      if (error?.response?.status === 429) {
        rateLimitUntil.set(accountKey, Date.now() + RATE_LIMIT_DURATION)

        lastRateLimitError.set(accountKey, error)
      }

      throw error
    })
    .finally(() => {
      // Do not accidentally clear a newer request.
      if (notificationRequests.get(accountKey) === request) {
        notificationRequests.delete(accountKey)
      }
    })

  notificationRequests.set(accountKey, request)

  return request
}

// --------------------------------------------------
// APPLY READ / DELETE STATE
// --------------------------------------------------

export const applyNotificationState = (generated = [], state = {}) => {
  const normalizedState = normalizeNotificationState(state)

  const deletedIds = new Set(normalizedState.deletedIds)
  const readIds = new Set(normalizedState.readIds)

  if (!Array.isArray(generated)) {
    return []
  }

  return generated
    .filter(item => {
      return item?.id && !deletedIds.has(String(item.id))
    })
    .map(item => ({
      ...item,
      isRead: readIds.has(String(item.id))
    }))
}
