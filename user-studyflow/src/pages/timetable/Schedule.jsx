import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock3,
  BookOpen,
  Dumbbell,
  Coffee,
  Moon,
  UserRound,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  X,
  Target,
  TrendingUp,
  CalendarCheck,
  Sparkles,
  Search,
  AlertCircle,
  Repeat,
  BarChart3,
  Maximize2,
  Minimize2,
  Download,
  Flame,
  Sunrise,
  Sunset
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import API from '../../services/api'
import {
  getSchedulesOffline,
  saveSchedulesOffline
} from '../../services/offlineDB'

import '../../styles/Schedule.css'

const GOAL_KEY = 'studyflow_schedule_daily_goal'

/* =========================================================
   ACCOUNT HELPERS
========================================================= */

const getCurrentAccountId = () => {
  try {
    const storedUser = JSON.parse(localStorage.getItem('userData') || '{}')
    const user = storedUser?.user || storedUser

    return String(user?._id || user?.id || user?.userId || 'guest')
  } catch {
    return 'guest'
  }
}

const getAccountGoalKey = accountId => `${GOAL_KEY}_${accountId}`

const getSavedGoal = accountId => {
  const saved = Number(localStorage.getItem(getAccountGoalKey(accountId)))

  return Number.isFinite(saved) && saved > 0 ? saved : 4
}

/* =========================================================
   DATE HELPERS
========================================================= */

function getLocalDate (date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')

  return `${y}-${m}-${d}`
}

const parseDate = date => new Date(`${date}T12:00:00`)

const addDays = (date, amount) => {
  const next = parseDate(date)
  next.setDate(next.getDate() + amount)
  return getLocalDate(next)
}

const getDuration = (start, end) => {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)

  return eh * 60 + em - sh * 60 - sm
}

const formatTime = time => {
  if (!time) return ''

  const [h, m] = time.split(':').map(Number)

  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${
    h >= 12 ? 'PM' : 'AM'
  }`
}

const formatDate = date =>
  parseDate(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  })

const getWeekDates = date => {
  const current = parseDate(date)
  const offset = current.getDay() === 0 ? -6 : 1 - current.getDay()

  const monday = new Date(current)
  monday.setDate(current.getDate() + offset)

  return Array.from({ length: 7 }, (_, i) => {
    const next = new Date(monday)
    next.setDate(monday.getDate() + i)

    return getLocalDate(next)
  })
}

const getMonthDates = date => {
  const current = parseDate(date)

  const first = new Date(current.getFullYear(), current.getMonth(), 1, 12)

  const offset = first.getDay() === 0 ? 6 : first.getDay() - 1
  first.setDate(first.getDate() - offset)

  return Array.from({ length: 42 }, (_, i) => {
    const day = new Date(first)
    day.setDate(first.getDate() + i)

    return getLocalDate(day)
  })
}

/* =========================================================
   CATEGORIES AND FORM
========================================================= */

const categories = [
  { value: 'Study', label: 'Study', icon: BookOpen },
  { value: 'Exercise', label: 'Exercise', icon: Dumbbell },
  { value: 'Break', label: 'Break', icon: Coffee },
  { value: 'Sleep', label: 'Sleep', icon: Moon },
  { value: 'Personal', label: 'Personal', icon: UserRound },
  { value: 'Other', label: 'Other', icon: Sparkles }
]

const getCategoryIcon = category =>
  categories.find(item => item.value === category)?.icon || Sparkles

const emptyForm = {
  title: '',
  category: 'Study',
  date: getLocalDate(),
  startTime: '09:00',
  endTime: '10:00',
  subject: '',
  repeat: 'Never',
  description: ''
}

/* =========================================================
   RECURRING SCHEDULE GENERATOR
========================================================= */

const getSchedulesForDate = (schedules, date) =>
  schedules
    .filter(schedule => {
      if (schedule.repeat === 'Daily') {
        return date >= schedule.date
      }

      if (schedule.repeat === 'Weekly') {
        if (date < schedule.date) return false

        return parseDate(schedule.date).getDay() === parseDate(date).getDay()
      }

      return schedule.date === date
    })
    .map(schedule => {
      const completedDates = schedule.completedDates || []

      const completed =
        schedule.repeat === 'Never'
          ? Boolean(schedule.completed)
          : completedDates.includes(date)

      return {
        ...schedule,
        completed,
        occurrenceDate: date,
        instanceId: `${schedule.id}-${date}`
      }
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

/* =========================================================
   ROUTINE TEMPLATES
========================================================= */

const routineTemplates = [
  {
    id: 'morning',
    title: 'Morning Routine',
    subtitle: 'Start your day with energy',
    description: 'A balanced start with movement, breakfast and planning.',
    icon: Sunrise,
    color: 'morning',
    activities: [
      ['Wake Up & Freshen Up', 'Personal', '06:00', '06:30'],
      ['Morning Exercise', 'Exercise', '06:30', '07:00'],
      ['Breakfast', 'Personal', '07:00', '07:30'],
      ['Plan Your Day', 'Other', '07:30', '07:45']
    ]
  },
  {
    id: 'study',
    title: 'Study Routine',
    subtitle: 'Build a focused study session',
    description: 'Deep focus, a short break, practice and revision.',
    icon: BookOpen,
    color: 'study',
    activities: [
      ['Deep Study Session', 'Study', '09:00', '10:30'],
      ['Short Refreshment Break', 'Break', '10:30', '10:45'],
      ['Practice & Problem Solving', 'Study', '10:45', '11:45'],
      ['Quick Revision', 'Study', '11:45', '12:15']
    ]
  },
  {
    id: 'night',
    title: 'Night Routine',
    subtitle: 'End your day peacefully',
    description: 'Review progress and prepare for tomorrow.',
    icon: Sunset,
    color: 'night',
    activities: [
      ['Daily Revision', 'Study', '20:00', '20:45'],
      ['Plan Tomorrow', 'Other', '20:45', '21:00'],
      ['Relax & Unwind', 'Break', '21:00', '21:30'],
      ['Get Ready for Sleep', 'Sleep', '21:30', '22:00']
    ]
  }
]

/* =========================================================
   MAIN COMPONENT
========================================================= */

const Schedule = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [studentName] = useState(localStorage.getItem('userName') || 'Student')

  const [accountId, setAccountId] = useState(getCurrentAccountId)

  const [selectedDate, setSelectedDate] = useState(getLocalDate())
  const [view, setView] = useState('daily')

  const [activities, setActivities] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  const [isOfflineMode, setIsOfflineMode] = useState(!navigator.onLine)

  const [hasLoadedSchedules, setHasLoadedSchedules] = useState(false)

  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [dailyGoal, setDailyGoal] = useState(() =>
    getSavedGoal(getCurrentAccountId())
  )

  const [modalOpen, setModalOpen] = useState(false)
  const [routineModalOpen, setRoutineModalOpen] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(false)
  const [focusMode, setFocusMode] = useState(false)

  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    ...emptyForm,
    date: getLocalDate()
  })

  const [message, setMessage] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')

  /* =======================================================
     OFFLINE STATUS
  ======================================================= */

  useEffect(() => {
    const handleOnline = () => setIsOfflineMode(false)
    const handleOffline = () => setIsOfflineMode(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  /* =======================================================
     ACCOUNT CHANGE DETECTION
  ======================================================= */

  useEffect(() => {
    const syncAccount = () => {
      const latestAccountId = getCurrentAccountId()

      setAccountId(previous =>
        previous !== latestAccountId ? latestAccountId : previous
      )
    }

    window.addEventListener('storage', syncAccount)

    return () => {
      window.removeEventListener('storage', syncAccount)
    }
  }, [])

  /* =======================================================
     ACCOUNT-SPECIFIC DAILY GOAL
  ======================================================= */

  useEffect(() => {
    setDailyGoal(getSavedGoal(accountId))
  }, [accountId])

  useEffect(() => {
    localStorage.setItem(getAccountGoalKey(accountId), String(dailyGoal))
  }, [dailyGoal, accountId])

  /* =======================================================
     NORMALIZE API SCHEDULE
  ======================================================= */

  const normalizeActivity = item => ({
    ...item,
    id: item._id || item.id,
    completedDates: item.completedDates || []
  })

  /* =======================================================
     FETCH SCHEDULES
     API FIRST, INDEXEDDB FALLBACK
  ======================================================= */

  useEffect(() => {
    let cancelled = false

    const fetchSchedules = async () => {
      setIsLoading(true)
      setHasLoadedSchedules(false)
      setActivities([])

      const online = navigator.onLine
      setIsOfflineMode(!online)

      // Offline: load account-specific cached schedules.
      if (!online) {
        try {
          const cachedSchedules = await getSchedulesOffline(accountId)

          if (cancelled) return

          setActivities(cachedSchedules.map(normalizeActivity))

          if (!cachedSchedules.length) {
            setMessage({
              type: 'warning',
              title: 'No offline schedule available',
              text: 'Connect to the internet to load your saved schedules.'
            })
          }
        } catch (error) {
          if (!cancelled) {
            console.error(error)
            setActivities([])

            setMessage({
              type: 'error',
              title: 'Unable to load offline schedule',
              text: 'Your saved offline schedule could not be accessed.'
            })
          }
        } finally {
          if (!cancelled) {
            setIsLoading(false)
            setHasLoadedSchedules(true)
          }
        }

        return
      }

      // Online: fetch from MongoDB API.
      try {
        const response = await API.get('/schedule')

        if (cancelled) return

        const records = Array.isArray(response.data?.schedules)
          ? response.data.schedules
          : []

        const normalizedRecords = records.map(normalizeActivity)

        setActivities(normalizedRecords)

        try {
          await saveSchedulesOffline(accountId, normalizedRecords)
        } catch (cacheError) {
          console.warn('Unable to cache schedules:', cacheError)
        }
      } catch (error) {
        if (cancelled) return

        // API failed: fallback to IndexedDB.
        try {
          const cachedSchedules = await getSchedulesOffline(accountId)

          if (cancelled) return

          setActivities(cachedSchedules.map(normalizeActivity))

          if (!cachedSchedules.length) {
            setMessage({
              type: 'error',
              title: 'Unable to load schedule',
              text:
                error.response?.data?.message ||
                'No saved offline schedules are available. Please try again when online.'
            })
          }
        } catch {
          if (!cancelled) {
            setActivities([])

            setMessage({
              type: 'error',
              title: 'Unable to load schedule',
              text: 'Please check your connection and try again.'
            })
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
          setHasLoadedSchedules(true)
        }
      }
    }

    fetchSchedules()

    // Reconnect: refresh from API.
    const handleOnline = () => {
      setIsOfflineMode(false)
      fetchSchedules()
    }

    const handleOffline = async () => {
      setIsOfflineMode(true)

      try {
        const cachedSchedules = await getSchedulesOffline(accountId)

        if (cancelled) return

        setActivities(cachedSchedules.map(normalizeActivity))

        setHasLoadedSchedules(true)
        setIsLoading(false)
      } catch (error) {
        console.error('Offline schedule loading failed:', error)
      }
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      cancelled = true

      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [accountId])

  /* =======================================================
     SAVE SUCCESSFULLY LOADED SCHEDULES TO INDEXEDDB
  ======================================================= */

  useEffect(() => {
    if (!hasLoadedSchedules || isOfflineMode) return

    saveSchedulesOffline(accountId, activities).catch(error => {
      console.warn('Unable to update schedule cache:', error)
    })
  }, [activities, accountId, hasLoadedSchedules, isOfflineMode])

  /* =======================================================
     DERIVED SCHEDULE DATA
  ======================================================= */

  const allSelectedActivities = useMemo(
    () => getSchedulesForDate(activities, selectedDate),
    [activities, selectedDate]
  )

  const selectedActivities = useMemo(
    () =>
      allSelectedActivities.filter(activity => {
        const matchesSearch = `
          ${activity.title}
          ${activity.subject || ''}
          ${activity.description || ''}
        `
          .toLowerCase()
          .includes(searchTerm.toLowerCase())

        return (
          matchesSearch &&
          (categoryFilter === 'All' || activity.category === categoryFilter)
        )
      }),
    [allSelectedActivities, searchTerm, categoryFilter]
  )

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate])

  const monthDates = useMemo(() => getMonthDates(selectedDate), [selectedDate])

  const totalMinutes = allSelectedActivities.reduce(
    (sum, item) => sum + getDuration(item.startTime, item.endTime),
    0
  )

  const studyMinutes = allSelectedActivities
    .filter(item => item.category === 'Study')
    .reduce((sum, item) => sum + getDuration(item.startTime, item.endTime), 0)

  const completedActivities = allSelectedActivities.filter(
    item => item.completed
  ).length

  const remainingActivities = allSelectedActivities.length - completedActivities

  const progress = allSelectedActivities.length
    ? Math.round((completedActivities / allSelectedActivities.length) * 100)
    : 0

  const now = new Date()
  const isSelectedToday = selectedDate === getLocalDate()

  const currentTime =
    `${String(now.getHours()).padStart(2, '0')}:` +
    `${String(now.getMinutes()).padStart(2, '0')}`

  const upcomingActivity = allSelectedActivities.find(
    item => !item.completed && (!isSelectedToday || item.endTime > currentTime)
  )

  const pastIncomplete = allSelectedActivities.filter(
    item =>
      !item.completed &&
      (selectedDate < getLocalDate() ||
        (isSelectedToday && item.endTime < currentTime))
  ).length

  /* =======================================================
     DATE NAVIGATION
  ======================================================= */

  const changeDate = amount => {
    setSelectedDate(addDays(selectedDate, amount))
  }

  const changeMonth = amount => {
    const date = parseDate(selectedDate)
    date.setMonth(date.getMonth() + amount)

    setSelectedDate(getLocalDate(date))
  }

  /* =======================================================
     ADD / EDIT SCHEDULE MODAL
  ======================================================= */

  const openAddModal = () => {
    if (isOfflineMode) return

    setEditingId(null)

    setForm({
      ...emptyForm,
      date: selectedDate
    })

    setModalOpen(true)
  }

  const openEditModal = schedule => {
    if (isOfflineMode) return

    setEditingId(schedule.id)

    setForm({
      title: schedule.title,
      category: schedule.category,
      date: schedule.date,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      subject: schedule.subject || '',
      repeat: schedule.repeat || 'Never',
      description: schedule.description || ''
    })

    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingId(null)

    setForm({
      ...emptyForm,
      date: selectedDate
    })
  }

  const handleFormChange = event => {
    setForm(previous => ({
      ...previous,
      [event.target.name]: event.target.value
    }))
  }

  /* =======================================================
     CONFLICT DETECTION
  ======================================================= */

  const hasTimeConflict = (candidate, existingSchedules) =>
    existingSchedules.some(
      item =>
        candidate.startTime < item.endTime && candidate.endTime > item.startTime
    )

  /* =======================================================
     CREATE / UPDATE SCHEDULE
  ======================================================= */

  const handleSubmit = async event => {
    event.preventDefault()

    if (!navigator.onLine || isOfflineMode) {
      setMessage({
        type: 'warning',
        title: 'You are offline',
        text: 'Adding or editing schedules is available when you are connected to the internet.'
      })
      return
    }

    if (isSaving) return

    if (!form.title.trim()) {
      setMessage({
        type: 'error',
        title: 'Schedule name required',
        text: 'Please enter a schedule name.'
      })

      return
    }

    if (form.startTime >= form.endTime) {
      setMessage({
        type: 'error',
        title: 'Invalid schedule time',
        text: 'End time must be later than start time.'
      })

      return
    }

    const otherSchedules = getSchedulesForDate(
      activities.filter(item => item.id !== editingId),
      form.date
    )

    if (hasTimeConflict(form, otherSchedules)) {
      setMessage({
        type: 'warning',
        title: 'Schedule conflict',
        text: 'Another schedule already exists during this time. Please choose a different time slot.'
      })

      return
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      subject: form.subject.trim(),
      description: form.description.trim()
    }

    try {
      setIsSaving(true)

      if (editingId) {
        const response = await API.put(`/schedule/${editingId}`, payload)

        const saved = normalizeActivity(response.data.schedule)

        setActivities(previous =>
          previous.map(item => (item.id === editingId ? saved : item))
        )

        setMessage({
          type: 'success',
          title: 'Schedule updated',
          text: 'Your schedule and its recurring series have been updated.'
        })
      } else {
        const response = await API.post('/schedule', payload)

        const saved = normalizeActivity(response.data.schedule)

        setActivities(previous => [...previous, saved])

        setMessage({
          type: 'success',
          title: 'Schedule added',
          text:
            form.repeat === 'Never'
              ? 'Your schedule has been added successfully.'
              : `Your schedule will repeat ${form.repeat.toLowerCase()}.`
        })
      }

      closeModal()
    } catch (error) {
      setMessage({
        type: error.response?.status === 409 ? 'warning' : 'error',

        title:
          error.response?.status === 409
            ? 'Schedule conflict'
            : 'Unable to save schedule',

        text: error.response?.data?.message || 'Please try again.'
      })
    } finally {
      setIsSaving(false)
    }
  }

  /* =======================================================
     COMPLETE / UNCOMPLETE SCHEDULE
  ======================================================= */

  const toggleComplete = async schedule => {
    if (!navigator.onLine || isOfflineMode) {
      setMessage({
        type: 'warning',
        title: 'You are offline',
        text: 'Schedule completion can only be updated online.'
      })
      return
    }

    const dates = schedule.completedDates || []

    const payload =
      schedule.repeat === 'Never'
        ? {
            completed: !schedule.completed
          }
        : {
            completedDates: dates.includes(schedule.occurrenceDate)
              ? dates.filter(date => date !== schedule.occurrenceDate)
              : [...dates, schedule.occurrenceDate]
          }

    try {
      const response = await API.put(`/schedule/${schedule.id}`, payload)

      const saved = normalizeActivity(response.data.schedule)

      setActivities(previous =>
        previous.map(item => (item.id === schedule.id ? saved : item))
      )
    } catch (error) {
      setMessage({
        type: 'error',
        title: 'Unable to update schedule',
        text: error.response?.data?.message || 'Please try again.'
      })
    }
  }

  /* =======================================================
     DELETE SCHEDULE
  ======================================================= */

  const confirmDelete = async () => {
    if (!deleteId || isDeleting) return

    if (!navigator.onLine || isOfflineMode) {
      setMessage({
        type: 'warning',
        title: 'You are offline',
        text: 'Deleting schedules is available when you are connected to the internet.'
      })
      return
    }

    try {
      setIsDeleting(true)

      await API.delete(`/schedule/${deleteId}`)

      setActivities(previous => previous.filter(item => item.id !== deleteId))

      setDeleteId(null)

      setMessage({
        type: 'success',
        title: 'Schedule deleted',
        text: 'The schedule and all its recurring occurrences have been removed.'
      })
    } catch (error) {
      setMessage({
        type: 'error',
        title: 'Unable to delete schedule',
        text: error.response?.data?.message || 'Please try again.'
      })
    } finally {
      setIsDeleting(false)
    }
  }

  /* =======================================================
     ADD ROUTINE TEMPLATE
  ======================================================= */

  const addRoutineTemplate = async template => {
    if (!navigator.onLine || isOfflineMode) {
      setMessage({
        type: 'warning',
        title: 'You are offline',
        text: 'Routine templates can only be added when you are connected to the internet.'
      })
      return
    }

    const additions = template.activities.map(row => ({
      title: row[0],
      category: row[1],
      startTime: row[2],
      endTime: row[3],
      date: selectedDate,
      subject: '',
      repeat: 'Never',
      description: `Added from ${template.title} template.`,
      completed: false,
      completedDates: [],
      sourceTemplate: template.id
    }))

    const existing = getSchedulesForDate(activities, selectedDate)

    const combined = [...existing]

    for (const addition of additions) {
      if (hasTimeConflict(addition, combined)) {
        setRoutineModalOpen(false)

        setMessage({
          type: 'warning',
          title: 'Routine time conflict',
          text: `Cannot add ${template.title}. "${addition.title}" overlaps an existing schedule. No activities were added.`
        })

        return
      }

      combined.push(addition)
    }

    try {
      const created = []

      for (const addition of additions) {
        const response = await API.post('/schedule', addition)

        created.push(normalizeActivity(response.data.schedule))
      }

      setActivities(previous => [...previous, ...created])

      setRoutineModalOpen(false)

      setMessage({
        type: 'success',
        title: 'Routine added successfully',
        text: `${template.title} with ${
          created.length
        } schedules has been added to ${formatDate(selectedDate)}.`
      })
    } catch (error) {
      setRoutineModalOpen(false)

      try {
        const response = await API.get('/schedule')

        const records = Array.isArray(response.data?.schedules)
          ? response.data.schedules
          : []

        const normalized = records.map(normalizeActivity)

        setActivities(normalized)

        await saveSchedulesOffline(accountId, normalized)
      } catch {
        // Keep existing UI data if refresh also fails.
      }

      setMessage({
        type: 'error',
        title: 'Unable to add complete routine',
        text:
          error.response?.data?.message ||
          'Some schedules may not have been saved. Please refresh your planner.'
      })
    }
  }

  /* =======================================================
     FREE TIME
  ======================================================= */

  const getDaySchedules = date => getSchedulesForDate(activities, date)

  const getFreeSlots = date => {
    const dayItems = getDaySchedules(date)

    const slots = []
    let cursor = '06:00'

    dayItems.forEach(item => {
      if (item.startTime > cursor) {
        slots.push({
          start: cursor,
          end: item.startTime,
          minutes: getDuration(cursor, item.startTime)
        })
      }

      if (item.endTime > cursor) {
        cursor = item.endTime
      }
    })

    if (cursor < '23:00') {
      slots.push({
        start: cursor,
        end: '23:00',
        minutes: getDuration(cursor, '23:00')
      })
    }

    return slots.filter(slot => slot.minutes >= 30)
  }

  const freeSlots = getFreeSlots(selectedDate)

  /* =======================================================
     PRODUCTIVITY STREAK
  ======================================================= */

  const getStreak = () => {
    let streak = 0
    let cursor = getLocalDate()

    const todayDone = getDaySchedules(cursor).some(item => item.completed)

    if (!todayDone) {
      cursor = addDays(cursor, -1)
    }

    for (let i = 0; i < 366; i++) {
      const dayItems = getDaySchedules(cursor)

      if (!dayItems.length || !dayItems.every(item => item.completed)) {
        break
      }

      streak += 1
      cursor = addDays(cursor, -1)
    }

    return streak
  }

  const streak = getStreak()

  const last7Dates = Array.from({ length: 7 }, (_, i) =>
    addDays(getLocalDate(), i - 6)
  )

  const weeklyStudyMinutes = last7Dates.reduce(
    (sum, date) =>
      sum +
      getDaySchedules(date)
        .filter(item => item.category === 'Study')
        .reduce(
          (total, item) => total + getDuration(item.startTime, item.endTime),
          0
        ),
    0
  )

  const weeklyCompleted = last7Dates.reduce(
    (sum, date) =>
      sum + getDaySchedules(date).filter(item => item.completed).length,
    0
  )

  /* =======================================================
     EXPORT SCHEDULE
  ======================================================= */

  const escapeHtml = value =>
    String(value).replace(
      /[&<>"']/g,
      char =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[char])
    )

  const exportSchedule = () => {
    const rows = getDaySchedules(selectedDate)

    const content = `
      <!doctype html>
      <html>
      <head>
        <title>StudyFlow Schedule</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 30px;
            color: #34313e;
          }

          h1 {
            color: #168f83;
          }

          p {
            color: #777;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }

          th, td {
            padding: 12px;
            border: 1px solid #ddd;
            text-align: left;
          }

          th {
            background: #eaf8f5;
          }
        </style>
      </head>
      <body>
        <h1>StudyFlow Daily Schedule</h1>
        <p>${formatDate(selectedDate)}</p>

        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Schedule</th>
              <th>Category</th>
              <th>Subject</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            ${rows
              .map(
                item => `
                  <tr>
                    <td>
                      ${formatTime(item.startTime)} -
                      ${formatTime(item.endTime)}
                    </td>
                    <td>${escapeHtml(item.title)}</td>
                    <td>${escapeHtml(item.category)}</td>
                    <td>${escapeHtml(item.subject || '-')}</td>
                    <td>${item.completed ? 'Completed' : 'Pending'}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </body>
      </html>
    `

    const win = window.open('', '_blank', 'width=900,height=700')

    if (!win) {
      setMessage({
        type: 'error',
        title: 'Export blocked',
        text: 'Please allow pop-ups to print or save your schedule as PDF.'
      })

      return
    }

    win.document.write(content)
    win.document.close()
    win.focus()
    win.print()
  }

  /* =======================================================
     SCHEDULE CARD
  ======================================================= */

  const renderActivity = (activity, index) => {
    const CategoryIcon = getCategoryIcon(activity.category)

    const duration = getDuration(activity.startTime, activity.endTime)

    return (
      <motion.div
        layout
        key={activity.instanceId || activity.id}
        className={
          `schedule-activity-card category-${activity.category.toLowerCase()} ` +
          `${activity.completed ? 'activity-completed' : ''}`
        }
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{
          duration: 0.23,
          delay: index * 0.025
        }}
        whileHover={{ y: -4 }}
      >
        <div className='activity-time'>
          <strong>{formatTime(activity.startTime)}</strong>
          <span>{formatTime(activity.endTime)}</span>
        </div>

        <div className='activity-timeline-line'>
          <span className='activity-timeline-dot' />
        </div>

        <div className='activity-content'>
          <div className='activity-main-info'>
            <div className='activity-category-icon'>
              <CategoryIcon size={19} />
            </div>

            <div className='activity-title-area'>
              <h4>{activity.title}</h4>

              <div className='activity-meta'>
                <span>{activity.category}</span>

                {activity.subject && (
                  <>
                    <span className='meta-dot'>•</span>
                    <span>{activity.subject}</span>
                  </>
                )}

                <span className='meta-dot'>•</span>

                <span>
                  {Math.floor(duration / 60)
                    ? `${Math.floor(duration / 60)}h `
                    : ''}
                  {duration % 60 ? `${duration % 60}m` : ''}
                </span>
              </div>
            </div>
          </div>

          {activity.description && (
            <p className='activity-description'>{activity.description}</p>
          )}

          <div className='activity-footer'>
            <button
              type='button'
              className={`activity-complete-btn ${
                activity.completed ? 'is-completed' : ''
              }`}
              onClick={() => toggleComplete(activity)}
              disabled={isOfflineMode}
              title={isOfflineMode ? 'Available when online' : 'Mark complete'}
            >
              {activity.completed ? (
                <CheckCircle2 size={16} />
              ) : (
                <Circle size={16} />
              )}

              {activity.completed ? 'Completed' : 'Mark complete'}
            </button>

            {activity.repeat !== 'Never' && (
              <span className='activity-repeat'>
                <Repeat size={13} />
                {activity.repeat}
              </span>
            )}

            {activity.sourceTemplate && (
              <span className='activity-repeat'>
                <Sparkles size={12} />
                Template
              </span>
            )}

            <div className='activity-actions'>
              <button
                type='button'
                title='Edit schedule'
                onClick={() => openEditModal(activity)}
                disabled={isOfflineMode}
              >
                <Pencil size={15} />
              </button>

              <button
                type='button'
                title='Delete schedule'
                onClick={() => setDeleteId(activity.id)}
                disabled={isOfflineMode}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  /* =======================================================
     MAIN UI
  ======================================================= */

  return (
    <div
      className={`dashboard-layout ${focusMode ? 'schedule-focus-mode' : ''}`}
    >
      {!focusMode && (
        <DashboardSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      )}

      <div className='dashboard-main'>
        {!focusMode && (
          <DashboardNavbar
            setSidebarOpen={setSidebarOpen}
            studentName={studentName}
          />
        )}

        <main className='dashboard-content schedule-page'>
          {/* OFFLINE NOTICE */}

          {isOfflineMode && (
            <div
              style={{
                padding: '12px 16px',
                marginBottom: '20px',
                borderRadius: '12px',
                background: 'rgba(233, 120, 96, 0.10)',
                border: '1px solid rgba(233, 120, 96, 0.25)',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}
            >
              <AlertCircle size={19} />

              <div>
                <strong>You're offline</strong>

                <p style={{ margin: 0, fontSize: '13px' }}>
                  Showing your saved schedules. Editing and other changes are
                  disabled until you reconnect.
                </p>
              </div>
            </div>
          )}

          {/* PAGE HEADER */}

          <motion.div
            className='schedule-page-header'
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div>
              <div className='schedule-eyebrow'>
                <Sparkles size={15} />
                YOUR PERSONAL PLANNER
              </div>

              <h1>My Schedule</h1>

              <p>Make time for what matters. Plan your day your way.</p>
            </div>

            <div className='schedule-header-actions'>
              <button
                type='button'
                className='schedule-secondary-btn'
                onClick={() => setRoutineModalOpen(true)}
                disabled={isOfflineMode}
              >
                <Sparkles size={17} />
                Routine Templates
              </button>

              <button
                type='button'
                className='schedule-add-btn'
                onClick={openAddModal}
                disabled={isOfflineMode}
              >
                <Plus size={19} />
                Add Schedule
              </button>
            </div>
          </motion.div>

          {/* STATS */}

          <section className='schedule-stats-grid'>
            <motion.div className='schedule-stat-card' whileHover={{ y: -5 }}>
              <div className='stat-icon coral-icon'>
                <CalendarCheck size={21} />
              </div>

              <div>
                <span>Total Schedules</span>
                <h3>{allSelectedActivities.length}</h3>
                <small>Planned for this day</small>
              </div>
            </motion.div>

            <motion.div className='schedule-stat-card' whileHover={{ y: -5 }}>
              <div className='stat-icon teal-icon'>
                <BookOpen size={21} />
              </div>

              <div>
                <span>Study Time</span>
                <h3>
                  {Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m
                </h3>
                <small>Dedicated learning time</small>
              </div>
            </motion.div>

            <motion.div className='schedule-stat-card' whileHover={{ y: -5 }}>
              <div className='stat-icon purple-icon'>
                <CheckCircle2 size={21} />
              </div>

              <div>
                <span>Completed</span>
                <h3>{completedActivities}</h3>
                <small>{remainingActivities} remaining</small>
              </div>
            </motion.div>

            <motion.div className='schedule-stat-card' whileHover={{ y: -5 }}>
              <div className='stat-icon yellow-icon'>
                <Clock3 size={21} />
              </div>

              <div>
                <span>Planned Time</span>
                <h3>
                  {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
                </h3>
                <small>Total scheduled duration</small>
              </div>
            </motion.div>
          </section>

          {/* INSIGHTS */}

          <section className='schedule-insights-grid'>
            <div className='schedule-insight-card goal-insight'>
              <div className='insight-heading'>
                <span className='insight-icon'>
                  <Target size={18} />
                </span>
                <span>DAILY STUDY GOAL</span>
              </div>

              <div className='goal-edit-row'>
                <strong>
                  {Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m{' '}
                  <small>of {dailyGoal}h</small>
                </strong>

                <label className='goal-select-label'>
                  Goal
                  <select
                    value={dailyGoal}
                    onChange={event => setDailyGoal(Number(event.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map(value => (
                      <option key={value} value={value}>
                        {value}h
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className='schedule-progress-track'>
                <motion.div
                  className='schedule-progress-fill'
                  animate={{
                    width: `${Math.min(
                      100,
                      (studyMinutes / (dailyGoal * 60)) * 100
                    )}%`
                  }}
                />
              </div>

              <small>
                {Math.max(0, dailyGoal * 60 - studyMinutes)} minutes left to
                reach your goal
              </small>
            </div>

            <div className='schedule-insight-card'>
              <div className='insight-heading'>
                <span className='insight-icon streak-icon'>
                  <Flame size={18} />
                </span>
                <span>PRODUCTIVITY STREAK</span>
              </div>

              <strong className='insight-big-number'>
                {streak} <small>days</small>
              </strong>

              <p>Consecutive days with all planned schedules completed.</p>
            </div>

            <div className='schedule-insight-card'>
              <div className='insight-heading'>
                <span className='insight-icon'>
                  <Clock3 size={18} />
                </span>
                <span>FREE TIME FOUND</span>
              </div>

              <strong className='insight-big-number'>
                {freeSlots.length} <small>slots</small>
              </strong>

              <p>
                {freeSlots.length
                  ? `${Math.floor(freeSlots[0].minutes / 60)}h ${
                      freeSlots[0].minutes % 60
                    }m in your first free slot`
                  : 'Your day is fully planned.'}
              </p>
            </div>
          </section>

          {/* DAILY PROGRESS */}

          <section className='schedule-progress-card'>
            <div className='progress-top'>
              <div>
                <span className='progress-label'>
                  <Target size={17} />
                  DAILY PROGRESS
                </span>

                <h3>You're making progress!</h3>

                <p>
                  {completedActivities} of {allSelectedActivities.length}{' '}
                  schedules completed
                  {pastIncomplete
                    ? ` · ${pastIncomplete} missed or overdue`
                    : ''}
                </p>
              </div>

              <div className='progress-percentage'>{progress}%</div>
            </div>

            <div className='schedule-progress-track'>
              <motion.div
                className='schedule-progress-fill'
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </section>

          {/* PLANNER */}

          <section className='schedule-planner-section'>
            <div className='planner-toolbar'>
              <div className='planner-heading'>
                <h2>Plan your time</h2>
                <p>Organize your schedules and make every hour count.</p>
              </div>

              <div className='planner-controls'>
                <div className='planner-view-toggle'>
                  <button
                    className={view === 'daily' ? 'active' : ''}
                    onClick={() => setView('daily')}
                    type='button'
                  >
                    Daily
                  </button>

                  <button
                    className={view === 'weekly' ? 'active' : ''}
                    onClick={() => setView('weekly')}
                    type='button'
                  >
                    Weekly
                  </button>

                  <button
                    className={view === 'monthly' ? 'active' : ''}
                    onClick={() => setView('monthly')}
                    type='button'
                  >
                    Monthly
                  </button>
                </div>

                <div className='planner-date-controls'>
                  <button
                    type='button'
                    onClick={() =>
                      view === 'monthly'
                        ? changeMonth(-1)
                        : changeDate(view === 'weekly' ? -7 : -1)
                    }
                    aria-label='Previous date'
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <button
                    type='button'
                    className='today-btn'
                    onClick={() => setSelectedDate(getLocalDate())}
                  >
                    Today
                  </button>

                  <button
                    type='button'
                    onClick={() =>
                      view === 'monthly'
                        ? changeMonth(1)
                        : changeDate(view === 'weekly' ? 7 : 1)
                    }
                    aria-label='Next date'
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                <button
                  type='button'
                  className='schedule-icon-btn'
                  title={focusMode ? 'Exit focus mode' : 'Focus mode'}
                  onClick={() => setFocusMode(value => !value)}
                >
                  {focusMode ? (
                    <Minimize2 size={17} />
                  ) : (
                    <Maximize2 size={17} />
                  )}
                </button>
              </div>
            </div>

            {/* DAILY VIEW */}

            {view === 'daily' && (
              <div className='daily-planner-layout'>
                <div className='daily-timeline-panel'>
                  <div className='timeline-panel-header'>
                    <div>
                      <h3>Daily timeline</h3>
                      <span>{formatDate(selectedDate)}</span>
                    </div>

                    <div className='timeline-filters'>
                      <div className='timeline-search'>
                        <Search size={16} />

                        <input
                          type='text'
                          placeholder='Search schedules'
                          value={searchTerm}
                          onChange={event => setSearchTerm(event.target.value)}
                        />
                      </div>

                      <select
                        aria-label='Filter by category'
                        value={categoryFilter}
                        onChange={event =>
                          setCategoryFilter(event.target.value)
                        }
                      >
                        <option value='All'>All categories</option>

                        {categories.map(item => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {isLoading ? (
                    <div className='schedule-empty-state'>
                      <div className='empty-state-icon'>
                        <Clock3 size={30} />
                      </div>

                      <h3>Loading your schedule...</h3>

                      <p>Fetching schedules from your StudyFlow account.</p>
                    </div>
                  ) : selectedActivities.length ? (
                    <div className='schedule-timeline'>
                      <AnimatePresence>
                        {selectedActivities.map(renderActivity)}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <div className='schedule-empty-state'>
                      <div className='empty-state-icon'>
                        <CalendarDays size={32} />
                      </div>

                      <h3>
                        {searchTerm || categoryFilter !== 'All'
                          ? 'No matching schedules'
                          : 'No schedules planned yet'}
                      </h3>

                      <p>
                        {searchTerm || categoryFilter !== 'All'
                          ? 'Try changing your search or category filter.'
                          : 'Your day is waiting to be planned. Add your first schedule or start with a routine template.'}
                      </p>

                      {!isOfflineMode && (
                        <button
                          type='button'
                          onClick={openAddModal}
                          className='empty-add-btn'
                        >
                          <Plus size={17} />
                          Add Schedule
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* DAILY SIDE PANEL */}

                <aside className='daily-side-panel'>
                  <div className='side-panel-card next-activity-card'>
                    <div className='side-card-heading'>
                      <span className='side-card-icon'>
                        <Clock3 size={18} />
                      </span>

                      <span>UP NEXT</span>
                    </div>

                    {upcomingActivity ? (
                      <>
                        <h3>{upcomingActivity.title}</h3>

                        <p>
                          {formatTime(upcomingActivity.startTime)} –{' '}
                          {formatTime(upcomingActivity.endTime)}
                        </p>

                        <span className='next-activity-category'>
                          {upcomingActivity.category}
                        </span>
                      </>
                    ) : (
                      <div className='side-empty-text'>
                        No upcoming schedules. Enjoy your free time!
                      </div>
                    )}
                  </div>

                  <div className='side-panel-card'>
                    <div className='side-card-heading'>
                      <span className='side-card-icon teal-side-icon'>
                        <TrendingUp size={18} />
                      </span>

                      <span>YOUR DAY</span>
                    </div>

                    <div className='day-summary-row'>
                      <span>Completed</span>
                      <strong>{completedActivities}</strong>
                    </div>

                    <div className='day-summary-row'>
                      <span>Remaining</span>
                      <strong>{remainingActivities}</strong>
                    </div>

                    <div className='day-summary-row'>
                      <span>Study duration</span>
                      <strong>
                        {Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m
                      </strong>
                    </div>

                    <div className='day-summary-row'>
                      <span>Missed / overdue</span>
                      <strong>{pastIncomplete}</strong>
                    </div>
                  </div>

                  <div className='side-panel-card free-time-card'>
                    <div className='side-card-heading'>
                      <span className='side-card-icon tip-side-icon'>
                        <Coffee size={18} />
                      </span>

                      <span>FREE TIME</span>
                    </div>

                    {freeSlots.length ? (
                      freeSlots.slice(0, 3).map((slot, index) => (
                        <div className='free-slot-row' key={index}>
                          <strong>
                            {formatTime(slot.start)} – {formatTime(slot.end)}
                          </strong>

                          <span>
                            {Math.floor(slot.minutes / 60)
                              ? `${Math.floor(slot.minutes / 60)}h `
                              : ''}
                            {slot.minutes % 60 ? `${slot.minutes % 60}m` : ''}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className='side-empty-text'>
                        No 30-minute free slots found between 6 AM and 11 PM.
                      </p>
                    )}
                  </div>

                  <div className='side-panel-card tip-card'>
                    <div className='side-card-heading'>
                      <span className='side-card-icon tip-side-icon'>
                        <Sparkles size={18} />
                      </span>

                      <span>PLANNER TIP</span>
                    </div>

                    <p>
                      Break study time into focused sessions and add short
                      breaks between them to stay productive.
                    </p>
                  </div>
                </aside>
              </div>
            )}

            {/* WEEKLY VIEW */}

            {view === 'weekly' && (
              <div className='weekly-planner'>
                <div className='weekly-grid'>
                  {weekDates.map(date => {
                    const dayActivities = getDaySchedules(date)
                    const isSelected = date === selectedDate
                    const isToday = date === getLocalDate()

                    return (
                      <button
                        type='button'
                        key={date}
                        className={`weekly-day-column ${
                          isSelected ? 'selected-day' : ''
                        }`}
                        onClick={() => {
                          setSelectedDate(date)
                          setView('daily')
                        }}
                      >
                        <div className='weekly-day-header'>
                          <span>
                            {parseDate(date).toLocaleDateString('en-US', {
                              weekday: 'short'
                            })}
                          </span>

                          <strong>{parseDate(date).getDate()}</strong>

                          {isToday && <small>Today</small>}
                        </div>

                        <div className='weekly-day-activities'>
                          {dayActivities.length ? (
                            dayActivities.map(activity => (
                              <div
                                key={activity.instanceId}
                                className={`weekly-activity-mini mini-${activity.category.toLowerCase()} ${
                                  activity.completed ? 'mini-completed' : ''
                                }`}
                              >
                                <span>{formatTime(activity.startTime)}</span>

                                <strong>{activity.title}</strong>
                              </div>
                            ))
                          ) : (
                            <span className='weekly-no-activity'>No plans</span>
                          )}
                        </div>

                        <span className='weekly-activity-count'>
                          {dayActivities.length} schedules
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* MONTHLY VIEW */}

            {view === 'monthly' && (
              <div className='monthly-calendar'>
                <div className='monthly-weekdays'>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                    day => (
                      <span key={day}>{day}</span>
                    )
                  )}
                </div>

                <div className='monthly-grid'>
                  {monthDates.map(date => {
                    const dayItems = getDaySchedules(date)

                    const isCurrentMonth =
                      parseDate(date).getMonth() ===
                      parseDate(selectedDate).getMonth()

                    const isToday = date === getLocalDate()

                    return (
                      <button
                        type='button'
                        key={date}
                        className={`monthly-day ${
                          !isCurrentMonth ? 'outside-month' : ''
                        } ${date === selectedDate ? 'selected-day' : ''} ${
                          isToday ? 'today' : ''
                        }`}
                        onClick={() => {
                          setSelectedDate(date)
                          setView('daily')
                        }}
                      >
                        <span className='monthly-day-number'>
                          {parseDate(date).getDate()}
                        </span>

                        {dayItems.slice(0, 3).map(item => (
                          <span
                            key={item.instanceId}
                            className={`monthly-event event-${item.category.toLowerCase()} ${
                              item.completed ? 'event-done' : ''
                            }`}
                          >
                            {item.title}
                          </span>
                        ))}

                        {dayItems.length > 3 && (
                          <small className='monthly-more'>
                            +{dayItems.length - 3} more
                          </small>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {/* BOTTOM ACTIONS */}

          <section className='schedule-bottom-actions'>
            <div>
              <h3>
                <BarChart3 size={19} />
                Your study insights
              </h3>

              <p>Review your recent consistency and learning time.</p>
            </div>

            <div className='schedule-bottom-buttons'>
              <button
                type='button'
                className='schedule-secondary-btn'
                onClick={() => setAnalyticsOpen(true)}
              >
                <TrendingUp size={16} />
                View Analytics
              </button>

              <button
                type='button'
                className='schedule-secondary-btn'
                onClick={exportSchedule}
              >
                <Download size={16} />
                Export PDF
              </button>
            </div>
          </section>
        </main>
      </div>

      {/* =====================================================
          ADD / EDIT SCHEDULE MODAL
      ===================================================== */}

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className='schedule-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                closeModal()
              }
            }}
          >
            <motion.div
              className='schedule-modal'
              initial={{ opacity: 0, y: 25, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.97 }}
            >
              <div className='schedule-modal-header'>
                <div>
                  <span className='modal-eyebrow'>SCHEDULE DETAILS</span>

                  <h2>{editingId ? 'Edit Schedule' : 'Add New Schedule'}</h2>

                  <p>Set up your personal schedule and manage your time.</p>
                </div>

                <button
                  type='button'
                  className='modal-close-btn'
                  onClick={closeModal}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className='schedule-form'>
                <div className='form-field'>
                  <label>Schedule name *</label>

                  <input
                    type='text'
                    name='title'
                    placeholder='e.g. JavaScript Study Session'
                    value={form.title}
                    onChange={handleFormChange}
                    maxLength={80}
                    required
                  />
                </div>

                <div className='form-field'>
                  <label>Schedule category</label>

                  <div className='category-picker'>
                    {categories.map(category => {
                      const Icon = category.icon

                      return (
                        <button
                          type='button'
                          key={category.value}
                          className={
                            form.category === category.value ? 'active' : ''
                          }
                          onClick={() =>
                            setForm(previous => ({
                              ...previous,
                              category: category.value
                            }))
                          }
                        >
                          <Icon size={17} />
                          <span>{category.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className='form-field'>
                  <label>Schedule date *</label>

                  <input
                    type='date'
                    name='date'
                    value={form.date}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className='form-row'>
                  <div className='form-field'>
                    <label>Start time *</label>

                    <input
                      type='time'
                      name='startTime'
                      value={form.startTime}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className='form-field'>
                    <label>End time *</label>

                    <input
                      type='time'
                      name='endTime'
                      value={form.endTime}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                </div>

                <div className='form-row'>
                  <div className='form-field'>
                    <label>Related subject (optional)</label>

                    <input
                      type='text'
                      name='subject'
                      placeholder='e.g. Data Structures'
                      value={form.subject}
                      onChange={handleFormChange}
                    />
                  </div>

                  <div className='form-field'>
                    <label>Repeat schedule</label>

                    <select
                      name='repeat'
                      value={form.repeat}
                      onChange={handleFormChange}
                    >
                      <option value='Never'>Does not repeat</option>
                      <option value='Daily'>Every day</option>
                      <option value='Weekly'>Every week</option>
                    </select>
                  </div>
                </div>

                <div className='form-field'>
                  <label>Schedule notes (optional)</label>

                  <textarea
                    name='description'
                    placeholder='Add details or notes about this schedule...'
                    value={form.description}
                    onChange={handleFormChange}
                    rows={3}
                    maxLength={300}
                  />
                </div>

                <div className='schedule-form-actions'>
                  <button
                    type='button'
                    className='form-cancel-btn'
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    type='submit'
                    className='form-submit-btn'
                    disabled={isSaving || isOfflineMode}
                  >
                    {isSaving
                      ? 'Saving...'
                      : editingId
                      ? 'Update Schedule'
                      : 'Add Schedule'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          ROUTINE TEMPLATES MODAL
      ===================================================== */}

      <AnimatePresence>
        {routineModalOpen && (
          <motion.div
            className='schedule-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setRoutineModalOpen(false)
              }
            }}
          >
            <motion.div
              className='schedule-routine-modal'
              initial={{ opacity: 0, y: 25, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.96 }}
            >
              <div className='schedule-modal-header'>
                <div>
                  <span className='modal-eyebrow'>BUILD YOUR DAILY HABIT</span>

                  <h2>Routine Templates</h2>

                  <p>
                    Choose a ready-made routine for {formatDate(selectedDate)}.
                  </p>
                </div>

                <button
                  type='button'
                  className='modal-close-btn'
                  onClick={() => setRoutineModalOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className='schedule-routine-list'>
                {routineTemplates.map((template, index) => {
                  const Icon = template.icon

                  return (
                    <motion.article
                      key={template.id}
                      className={`routine-template-card routine-${template.color}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.07 }}
                      whileHover={{ y: -4 }}
                    >
                      <div className='routine-template-top'>
                        <span className='routine-template-icon'>
                          <Icon size={24} />
                        </span>

                        <span className='routine-activity-count'>
                          {template.activities.length} schedules
                        </span>
                      </div>

                      <h3>{template.title}</h3>
                      <h4>{template.subtitle}</h4>
                      <p>{template.description}</p>

                      <div className='routine-template-activities'>
                        {template.activities.map((row, i) => (
                          <div className='routine-preview-item' key={i}>
                            <span className='routine-preview-dot' />

                            <span className='routine-preview-title'>
                              {row[0]}
                            </span>

                            <span className='routine-preview-time'>
                              {formatTime(row[2])}
                            </span>
                          </div>
                        ))}
                      </div>

                      <button
                        type='button'
                        className='routine-use-btn'
                        onClick={() => addRoutineTemplate(template)}
                        disabled={isOfflineMode}
                      >
                        <Plus size={16} />
                        Use This Routine
                      </button>
                    </motion.article>
                  )
                })}
              </div>

              <div className='schedule-routine-footer'>
                <Sparkles size={15} />
                Schedules can be edited or repeated after adding.
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          ANALYTICS MODAL
      ===================================================== */}

      <AnimatePresence>
        {analyticsOpen && (
          <motion.div
            className='schedule-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setAnalyticsOpen(false)
              }
            }}
          >
            <motion.div
              className='schedule-analytics-modal'
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15 }}
            >
              <div className='schedule-modal-header'>
                <div>
                  <span className='modal-eyebrow'>YOUR CONSISTENCY</span>

                  <h2>Study Analytics</h2>

                  <p>Your last seven days at a glance.</p>
                </div>

                <button
                  type='button'
                  className='modal-close-btn'
                  onClick={() => setAnalyticsOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className='analytics-summary-grid'>
                <div>
                  <BookOpen size={19} />

                  <strong>
                    {Math.floor(weeklyStudyMinutes / 60)}h{' '}
                    {weeklyStudyMinutes % 60}m
                  </strong>

                  <span>Study time</span>
                </div>

                <div>
                  <CheckCircle2 size={19} />

                  <strong>{weeklyCompleted}</strong>

                  <span>Completed schedules</span>
                </div>

                <div>
                  <Flame size={19} />

                  <strong>{streak} days</strong>

                  <span>Current streak</span>
                </div>
              </div>

              <div className='analytics-week-bars'>
                {last7Dates.map(date => {
                  const mins = getDaySchedules(date)
                    .filter(item => item.category === 'Study')
                    .reduce(
                      (sum, item) =>
                        sum + getDuration(item.startTime, item.endTime),
                      0
                    )

                  const max = Math.max(weeklyStudyMinutes, 1)

                  return (
                    <div className='analytics-bar-column' key={date}>
                      <strong>
                        {mins ? `${Math.round((mins / 60) * 10) / 10}h` : '—'}
                      </strong>

                      <div className='analytics-bar-track'>
                        <span
                          style={{
                            height: `${Math.max(
                              mins ? 5 : 0,
                              (mins / max) * 100
                            )}%`
                          }}
                        />
                      </div>

                      <small>
                        {parseDate(date).toLocaleDateString('en-US', {
                          weekday: 'short'
                        })}
                      </small>
                    </div>
                  )
                })}
              </div>

              <p className='analytics-note'>
                Analytics are calculated from schedules saved in your StudyFlow
                account.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          DELETE CONFIRMATION
      ===================================================== */}

      <AnimatePresence>
        {deleteId && (
          <motion.div
            className='schedule-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className='schedule-confirm-modal'
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15 }}
            >
              <div className='confirm-icon'>
                <Trash2 size={23} />
              </div>

              <h3>Delete this schedule?</h3>

              <p>
                This schedule and all its recurring occurrences will be
                permanently removed from your planner.
              </p>

              <div className='confirm-actions'>
                <button
                  type='button'
                  onClick={() => setDeleteId(null)}
                  className='form-cancel-btn'
                >
                  Cancel
                </button>

                <button
                  type='button'
                  onClick={confirmDelete}
                  className='delete-confirm-btn'
                  disabled={isDeleting || isOfflineMode}
                >
                  {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          SUCCESS / ERROR / WARNING MESSAGE
      ===================================================== */}

      <AnimatePresence>
        {message && (
          <motion.div
            className='schedule-modal-overlay message-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setMessage(null)
              }
            }}
          >
            <motion.div
              className='schedule-message-modal'
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.96 }}
            >
              <div className={`message-icon message-${message.type}`}>
                {message.type === 'success' ? (
                  <CheckCircle2 size={25} />
                ) : (
                  <AlertCircle size={25} />
                )}
              </div>

              <h3>{message.title}</h3>

              <p>{message.text}</p>

              <button
                type='button'
                className='form-submit-btn message-ok-btn'
                onClick={() => setMessage(null)}
              >
                Okay
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Schedule
