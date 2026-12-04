import API from '../services/api'

export const STATE_KEY = 'studyflow_notification_state'

export const readNotificationState = () => {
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

export const saveNotificationState = state => {
  localStorage.setItem(STATE_KEY, JSON.stringify(state))
  window.dispatchEvent(new Event('studyflow-notifications-updated'))
}

const extractArray = (response, keys) => {
  const body = response?.data ?? response

  if (Array.isArray(body)) return body

  for (const key of keys) {
    if (Array.isArray(body?.[key])) return body[key]
  }

  if (body?.data) {
    if (Array.isArray(body.data)) return body.data

    for (const key of keys) {
      if (Array.isArray(body.data?.[key])) return body.data[key]
    }
  }

  return []
}

const getId = item => String(item?._id || item?.id || '')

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


const formatDate = value => {
  if (!value) return ''

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  })
}

export const formatTime = value => {
  if (!value) return ''

  const [hours, minutes] = String(value).split(':').map(Number)
  const date = new Date()

  date.setHours(hours || 0, minutes || 0, 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit'
  })
}

const getWeekdayNumber = day => {
  if (typeof day === 'number' || !Number.isNaN(Number(day))) {
    return Number(day)
  }

  const names = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

  return names.indexOf(String(day).toLowerCase().slice(0, 3))
}

const happensToday = (item, todayKey, weekday) => {
  const date = String(
    item.date || item.activityDate || item.startDate || ''
  ).slice(0, 10)

  const repeat = String(item.repeat || 'Never').toLowerCase()

  const days = item.days || item.repeatDays || item.selectedDays || []

  if (date === todayKey) return true
  if (repeat === 'daily') return true

  if (repeat === 'weekly') {
    return days.some(day => getWeekdayNumber(day) === weekday)
  }

  return false
}

const isCompletedToday = (item, todayKey) => {
  return (
    item.completed === true ||
    item.isCompleted === true ||
    (Array.isArray(item.completedDates) &&
      item.completedDates.includes(todayKey))
  )
}

export const fetchGeneratedNotifications = async () => {
  const [taskResponse, scheduleResponse, routineResponse] = await Promise.all([
    API.get('/tasks'),
    API.get('/schedule'),
    API.get('/daily-routines')
  ])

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

  // TASK DEADLINES
  tasks.forEach(task => {
    if (
      !getId(task) ||
      task.status === 'Completed' ||
      task.completed === true ||
      !task.dueDate
    ) {
      return
    }

    const dueDate = String(task.dueDate).slice(0, 10)

    const daysAway = Math.round(
      (new Date(`${dueDate}T00:00:00`) - new Date(`${todayKey}T00:00:00`)) /
        86400000
    )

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

  // SCHEDULE ACTIVITIES
  schedules.forEach(activity => {
    if (!getId(activity)) return
    if (!happensToday(activity, todayKey, weekday)) return
    if (isCompletedToday(activity, todayKey)) return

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

  // DAILY ROUTINE
  routines.forEach(routine => {
    if (!getId(routine)) return

    const days = Array.isArray(routine.days) ? routine.days : []

    if (days.length && !days.some(day => getWeekdayNumber(day) === weekday)) {
      return
    }

    if (isCompletedToday(routine, todayKey)) return

    notifications.push({
      id: `routine-${getId(routine)}`,
      type: 'routine',
      title: 'Daily routine reminder',
      message: routine.title || 'Routine activity',
      detail: `${routine.category || 'Personal'} · ${
        formatTime(routine.startTime) || 'Today'
      }`,
      date: todayKey,
      time: routine.startTime || '23:59',
      priority: 'Low',
      source: 'Daily Routine'
    })
  })

  return notifications.sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  )
}

export const applyNotificationState = (generated, state) => {
  return generated
    .filter(item => !state.deletedIds.includes(item.id))
    .map(item => ({
      ...item,
      isRead: state.readIds.includes(item.id)
    }))
}
