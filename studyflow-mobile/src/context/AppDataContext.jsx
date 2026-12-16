import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import API from '../services/api'
import { useAuth } from './AuthContext'

const AppDataContext = createContext(null)

const STORAGE_KEY = '@studyflow_app_data'

const todayKey = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getDateOffset = (dateString, offset = 0) => {
  const date = new Date(`${dateString}T12:00:00`)
  date.setDate(date.getDate() + offset)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatDate = dateString => {
  if (!dateString) return ''

  const date = String(dateString).slice(0, 10)

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return dateString

  const [year, month, day] = date.split('-')

  return `${day}/${month}/${year}`
}

const formatTime12Hour = time => {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return time

  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const formattedHours = hours % 12 || 12

  return `${formattedHours}:${String(minutes).padStart(2, '0')} ${period}`
}

const getTimeLabel = dueDate => {
  const today = todayKey()

  if (dueDate < today) return `Overdue • ${formatDate(dueDate)}`
  if (dueDate === today) return `Due today • ${formatDate(dueDate)}`
  if (dueDate === getDateOffset(today, 1)) {
    return `Tomorrow • ${formatDate(dueDate)}`
  }

  return formatDate(dueDate)
}

const getResponseArray = (response, key) => {
  const data = response?.data

  if (Array.isArray(data?.[key])) return data[key]
  if (Array.isArray(data?.data?.[key])) return data.data[key]
  if (Array.isArray(data)) return data

  return []
}

const isScheduleForToday = schedule => {
  const today = todayKey()

  if (!schedule.date || schedule.date > today) return false

  if (schedule.repeat === 'Daily') return true

  if (schedule.repeat === 'Weekly') {
    const originalDate = new Date(`${schedule.date}T12:00:00`)
    const currentDate = new Date(`${today}T12:00:00`)

    return originalDate.getDay() === currentDate.getDay()
  }

  return schedule.date === today
}

const generateNotifications = (tasks, schedules, routines) => {
  const today = todayKey()
  const notifications = []

  // Task notifications
  tasks.forEach(task => {
    const dueDate = String(task.dueDate || '').slice(0, 10)
    const status = task.status || (task.completed ? 'Completed' : 'Pending')

    if (
      !dueDate ||
      status === 'Completed' ||
      dueDate > getDateOffset(today, 3)
    ) {
      return
    }

    const overdue = dueDate < today
    const dueToday = dueDate === today

    notifications.push({
      id: `task-${task._id || task.id}-${dueDate}`,
      title: overdue
        ? 'Task overdue'
        : dueToday
        ? 'Task due today'
        : 'Upcoming task deadline',
      message: overdue
        ? `${task.title} is overdue. Complete it as soon as possible.`
        : dueToday
        ? `${task.title} is due today. Do not miss your deadline.`
        : `${task.title} is due on ${formatDate(
            dueDate
          )}. Plan your work ahead.`,
      category: 'Tasks',
      time: getTimeLabel(dueDate),
      icon: 'target',
      read: false,
      source: 'task',
      sourceId: String(task._id || task.id)
    })
  })

  // Schedule notifications
  schedules.forEach(schedule => {
    if (!isScheduleForToday(schedule)) return

    const occurrenceDate = today

    const completed =
      schedule.repeat === 'Never'
        ? Boolean(schedule.completed)
        : Array.isArray(schedule.completedDates) &&
          schedule.completedDates.includes(occurrenceDate)

    if (completed) return

    notifications.push({
      id: `schedule-${schedule._id || schedule.id}-${occurrenceDate}`,
      title: 'Today’s schedule',
      message: `${schedule.title} is scheduled for today${
        schedule.startTime ? ` at ${formatTime12Hour(schedule.startTime)}` : ''
      }.`,
      category: 'Schedule',
      time: schedule.startTime ? formatTime12Hour(schedule.startTime) : 'Today',
      icon: 'calendar',
      read: false,
      source: 'schedule',
      sourceId: String(schedule._id || schedule.id)
    })
  })

  // Daily routine notifications
  const weekday = new Date(`${today}T12:00:00`).getDay()

  routines.forEach(routine => {
    if (!Array.isArray(routine.days) || !routine.days.includes(weekday)) {
      return
    }

    const completed =
      Array.isArray(routine.completedDates) &&
      routine.completedDates.includes(today)

    if (completed) return

    notifications.push({
      id: `routine-${routine._id || routine.id}-${today}`,
      title: 'Daily routine reminder',
      message: `${routine.title} is part of your routine today${
        routine.startTime ? ` at ${formatTime12Hour(routine.startTime)}` : ''
      }.`,
      category: 'Routine',
      time: routine.startTime ? formatTime12Hour(routine.startTime) : 'Today',
      icon: 'book',
      read: false,
      source: 'routine',
      sourceId: String(routine._id || routine.id)
    })
  })

  return notifications
}

const mergeNotifications = (generated, previous, dismissedIds) => {
  const previousMap = new Map(previous.map(item => [item.id, item]))

  return generated
    .filter(item => !dismissedIds.includes(item.id))
    .map(item => ({
      ...item,
      read: previousMap.get(item.id)?.read || false
    }))
    .concat(
      previous.filter(item => !item.source && !dismissedIds.includes(item.id))
    )
    .sort((a, b) => {
      if (a.read !== b.read) return a.read ? 1 : -1
      return String(a.time).localeCompare(String(b.time))
    })
}

export function AppDataProvider ({ children }) {
  const { user, isAuthenticated, isAuthLoading } = useAuth()

  const accountId = String(user?._id || user?.id || user?.email || '')

  const storageKey = accountId ? `${STORAGE_KEY}_${accountId}` : STORAGE_KEY

  const [sessions, setSessions] = useState([])
  const [routine, setRoutine] = useState([])
  const [tasks, setTasks] = useState([])
  const [subjects, setSubjects] = useState([])
  const [notifications, setNotifications] = useState([])
  const [dismissedIds, setDismissedIds] = useState([])
  const [isDataLoaded, setIsDataLoaded] = useState(false)

  // Refresh notifications from backend
  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) return

    try {
      const [taskResponse, scheduleResponse, routineResponse] =
        await Promise.allSettled([
          API.get('/tasks'),
          API.get('/schedule'),
          API.get('/daily-routines')
        ])

      const taskData =
        taskResponse.status === 'fulfilled'
          ? getResponseArray(taskResponse.value, 'tasks')
          : []

      const scheduleData =
        scheduleResponse.status === 'fulfilled'
          ? getResponseArray(scheduleResponse.value, 'schedules')
          : []

      const routineData =
        routineResponse.status === 'fulfilled'
          ? getResponseArray(routineResponse.value, 'routines')
          : []

      if (
        taskResponse.status === 'rejected' &&
        scheduleResponse.status === 'rejected' &&
        routineResponse.status === 'rejected'
      ) {
        console.log('Unable to refresh StudyFlow notifications')
        return
      }

      const generated = generateNotifications(
        taskData,
        scheduleData,
        routineData
      )

      setNotifications(previous =>
        mergeNotifications(generated, previous, dismissedIds)
      )
    } catch (error) {
      console.log('StudyFlow notification refresh error:', error?.message)
    }
  }, [isAuthenticated, dismissedIds])

  // Restore account-specific data
  useEffect(() => {
    let mounted = true

    const loadData = async () => {
      if (isAuthLoading) return

      if (!isAuthenticated || !accountId) {
        setSessions([])
        setRoutine([])
        setTasks([])
        setSubjects([])
        setNotifications([])
        setDismissedIds([])
        setIsDataLoaded(true)
        return
      }

      setIsDataLoaded(false)

      try {
        const savedData = await AsyncStorage.getItem(storageKey)

        if (!mounted) return

        if (savedData) {
          const parsedData = JSON.parse(savedData)

          setSessions(
            Array.isArray(parsedData.sessions) ? parsedData.sessions : []
          )

          setRoutine(
            Array.isArray(parsedData.routine) ? parsedData.routine : []
          )

          setTasks(Array.isArray(parsedData.tasks) ? parsedData.tasks : [])

          setSubjects(
            Array.isArray(parsedData.subjects) ? parsedData.subjects : []
          )

          setNotifications(
            Array.isArray(parsedData.notifications)
              ? parsedData.notifications
              : []
          )

          setDismissedIds(
            Array.isArray(parsedData.dismissedIds)
              ? parsedData.dismissedIds
              : []
          )
        } else {
          setSessions([])
          setRoutine([])
          setTasks([])
          setSubjects([])
          setNotifications([])
          setDismissedIds([])
        }
      } catch (error) {
        console.log('StudyFlow data loading error:', error)
      } finally {
        if (mounted) setIsDataLoaded(true)
      }
    }

    loadData()

    return () => {
      mounted = false
    }
  }, [isAuthLoading, isAuthenticated, accountId, storageKey])

  // Save account-specific data
  useEffect(() => {
    if (!isDataLoaded || !isAuthenticated || !accountId) return

    const saveData = async () => {
      try {
        await AsyncStorage.setItem(
          storageKey,
          JSON.stringify({
            sessions,
            routine,
            tasks,
            subjects,
            notifications,
            dismissedIds
          })
        )
      } catch (error) {
        console.log('StudyFlow data saving error:', error)
      }
    }

    saveData()
  }, [
    sessions,
    routine,
    tasks,
    subjects,
    notifications,
    dismissedIds,
    isDataLoaded,
    isAuthenticated,
    accountId,
    storageKey
  ])

  // Automatically refresh after loading
  useEffect(() => {
    if (!isDataLoaded || !isAuthenticated) return

    refreshNotifications()
  }, [isDataLoaded, isAuthenticated, refreshNotifications])

  // Schedule functions
  const addSession = useCallback(session => {
    setSessions(previous => [
      ...previous,
      { ...session, id: String(Date.now()) }
    ])
  }, [])

  const updateSession = useCallback((id, updatedSession) => {
    setSessions(previous =>
      previous.map(item =>
        item.id === id ? { ...item, ...updatedSession } : item
      )
    )
  }, [])

  const deleteSession = useCallback(id => {
    setSessions(previous => previous.filter(item => item.id !== id))
  }, [])

  // Routine functions
  const addRoutine = useCallback(activity => {
    setRoutine(previous => [
      ...previous,
      { ...activity, id: String(Date.now()) }
    ])
  }, [])

  const updateRoutine = useCallback((id, updatedActivity) => {
    setRoutine(previous =>
      previous.map(item =>
        item.id === id ? { ...item, ...updatedActivity } : item
      )
    )
  }, [])

  const deleteRoutine = useCallback(id => {
    setRoutine(previous => previous.filter(item => item.id !== id))
  }, [])

  // Task functions
  const addTask = useCallback(task => {
    setTasks(previous => [
      ...previous,
      {
        ...task,
        id: String(Date.now()),
        completed: false
      }
    ])
  }, [])

  const updateTask = useCallback((id, updatedTask) => {
    setTasks(previous =>
      previous.map(item =>
        item.id === id ? { ...item, ...updatedTask } : item
      )
    )
  }, [])

  const deleteTask = useCallback(id => {
    setTasks(previous => previous.filter(item => item.id !== id))
  }, [])

  const toggleTask = useCallback(id => {
    setTasks(previous =>
      previous.map(item =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    )
  }, [])

  // Subject functions
  const addSubject = useCallback(subject => {
    setSubjects(previous => [
      ...previous,
      { ...subject, id: String(Date.now()) }
    ])
  }, [])

  const updateSubject = useCallback((id, updatedSubject) => {
    setSubjects(previous =>
      previous.map(item =>
        item.id === id ? { ...item, ...updatedSubject } : item
      )
    )
  }, [])

  const deleteSubject = useCallback(id => {
    setSubjects(previous => previous.filter(item => item.id !== id))
  }, [])

  const updateSubjectProgress = useCallback((id, completedChapters) => {
    setSubjects(previous =>
      previous.map(item =>
        item.id === id
          ? { ...item, completedChapters: String(completedChapters) }
          : item
      )
    )
  }, [])

  // Notification functions
  const addNotification = useCallback(notification => {
    setNotifications(previous => [
      {
        ...notification,
        id: String(Date.now()),
        read: false
      },
      ...previous
    ])
  }, [])

  const updateNotification = useCallback((id, updatedNotification) => {
    setNotifications(previous =>
      previous.map(item =>
        item.id === id ? { ...item, ...updatedNotification } : item
      )
    )
  }, [])

  const deleteNotification = useCallback(id => {
    setNotifications(previous => previous.filter(item => item.id !== id))

    setDismissedIds(previous =>
      previous.includes(id) ? previous : [...previous, id]
    )
  }, [])

  const markNotificationAsRead = useCallback(id => {
    setNotifications(previous =>
      previous.map(item => (item.id === id ? { ...item, read: true } : item))
    )
  }, [])

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications(previous =>
      previous.map(item => ({ ...item, read: true }))
    )
  }, [])

  const clearAllNotifications = useCallback(() => {
    setDismissedIds(previous => [
      ...new Set([...previous, ...notifications.map(item => item.id)])
    ])

    setNotifications([])
  }, [notifications])

  const value = {
    sessions,
    setSessions,
    addSession,
    updateSession,
    deleteSession,

    routine,
    setRoutine,
    addRoutine,
    updateRoutine,
    deleteRoutine,

    tasks,
    setTasks,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,

    subjects,
    setSubjects,
    addSubject,
    updateSubject,
    deleteSubject,
    updateSubjectProgress,

    notifications,
    setNotifications,
    addNotification,
    updateNotification,
    deleteNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearAllNotifications,
    refreshNotifications,

    isDataLoaded
  }

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  )
}

export function useAppData () {
  const context = useContext(AppDataContext)

  if (!context) {
    throw new Error('useAppData must be used inside AppDataProvider')
  }

  return context
}
