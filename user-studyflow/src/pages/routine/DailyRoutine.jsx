import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  AlarmClock,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Coffee,
  Dumbbell,
  Edit3,
  Flame,
  Heart,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
  Trash2,
  Utensils,
  X,
  Zap
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import { useTheme } from '../../context/ThemeContext'
import API from '../../services/api'
import {
  getDailyRoutinesOffline,
  saveDailyRoutinesOffline
} from '../../services/offlineDB'
import '../../styles/DailyRoutine.css'

const DAYS = [
  { short: 'Mon', full: 'Monday', value: 1 },
  { short: 'Tue', full: 'Tuesday', value: 2 },
  { short: 'Wed', full: 'Wednesday', value: 3 },
  { short: 'Thu', full: 'Thursday', value: 4 },
  { short: 'Fri', full: 'Friday', value: 5 },
  { short: 'Sat', full: 'Saturday', value: 6 },
  { short: 'Sun', full: 'Sunday', value: 0 }
]

const CATEGORIES = [
  'Morning',
  'Study',
  'Health',
  'Meals',
  'Break',
  'Personal',
  'Sleep'
]

const ICONS = {
  Morning: Sun,
  Study: BookOpen,
  Health: Dumbbell,
  Meals: Utensils,
  Break: Coffee,
  Personal: Heart,
  Sleep: Moon
}

const COLORS = {
  Morning: '#E99B52',
  Study: '#168F83',
  Health: '#E97860',
  Meals: '#D69B42',
  Break: '#8C78C7',
  Personal: '#D47A9B',
  Sleep: '#6886C7'
}

const getStoredAccountId = () => {
  try {
    const storedUser = localStorage.getItem('userData')

    if (!storedUser) return 'guest'

    const parsed = JSON.parse(storedUser)
    const user = parsed?.data?.user || parsed?.user || parsed?.data || parsed
    const id = user?._id || user?.id || user?.userId

    return id ? String(id) : 'guest'
  } catch {
    return 'guest'
  }
}

const TEMPLATES = [
  {
    id: 'student',
    name: 'Student Routine',
    description: 'Balanced routine for study and personal time',
    icon: BookOpen,
    routines: [
      ['Wake up & freshen up', 'Morning', '06:00', '06:30'],
      ['Morning exercise', 'Health', '06:30', '07:00'],
      ['Breakfast', 'Meals', '07:00', '07:30'],
      ['Deep study session', 'Study', '08:00', '10:00'],
      ['Short break', 'Break', '10:00', '10:20'],
      ['Second study session', 'Study', '10:20', '12:00'],
      ['Lunch', 'Meals', '13:00', '13:30'],
      ['Revision time', 'Study', '16:00', '17:00'],
      ['Evening walk', 'Health', '17:30', '18:00'],
      ['Personal time', 'Personal', '20:00', '21:00'],
      ['Sleep preparation', 'Sleep', '22:00', '22:30']
    ]
  },
  {
    id: 'healthy',
    name: 'Healthy Lifestyle',
    description: 'Build healthy habits throughout the day',
    icon: Heart,
    routines: [
      ['Wake up', 'Morning', '05:30', '06:00'],
      ['Yoga & stretching', 'Health', '06:00', '06:45'],
      ['Healthy breakfast', 'Meals', '07:30', '08:00'],
      ['Hydration break', 'Break', '10:30', '10:45'],
      ['Lunch', 'Meals', '13:00', '13:30'],
      ['Evening walk', 'Health', '17:00', '17:45'],
      ['Personal relaxation', 'Personal', '20:00', '21:00'],
      ['Sleep routine', 'Sleep', '22:00', '22:30']
    ]
  },
  {
    id: 'focus',
    name: 'Deep Focus Routine',
    description: 'A structured day for productive study',
    icon: Zap,
    routines: [
      ['Morning preparation', 'Morning', '06:00', '06:30'],
      ['Deep work session 1', 'Study', '07:00', '09:00'],
      ['Refreshment break', 'Break', '09:00', '09:20'],
      ['Deep work session 2', 'Study', '09:20', '11:20'],
      ['Lunch break', 'Meals', '13:00', '13:45'],
      ['Practice session', 'Study', '15:00', '17:00'],
      ['Exercise', 'Health', '17:30', '18:00'],
      ['Relaxation', 'Personal', '20:00', '21:00'],
      ['Sleep', 'Sleep', '22:30', '23:00']
    ]
  }
]

const todayKey = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getDateKey = date => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getDayNumber = date => date.getDay()

const timeToMinutes = time => {
  if (!time || typeof time !== 'string') return 0

  const [hours, minutes] = time.split(':').map(Number)

  return hours * 60 + minutes
}

const formatTime = time => {
  if (!time) return ''

  const [hours, minutes] = time.split(':').map(Number)
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const formattedHours = hours % 12 || 12

  return `${formattedHours}:${String(minutes).padStart(2, '0')} ${suffix}`
}

const getDuration = (start, end) => {
  const difference = timeToMinutes(end) - timeToMinutes(start)

  if (difference <= 0) return 'Invalid duration'

  const hours = Math.floor(difference / 60)
  const minutes = difference % 60

  if (hours && minutes) return `${hours}h ${minutes}m`
  if (hours) return `${hours}h`

  return `${minutes}m`
}

const createEmptyForm = () => ({
  title: '',
  category: 'Study',
  startTime: '08:00',
  endTime: '09:00',
  days: [1, 2, 3, 4, 5],
  description: ''
})

const normalizeRoutine = routine => {
  const days = Array.isArray(routine.days) ? routine.days : []

  const stableId =
    routine._id ||
    routine.id ||
    [
      routine.title || 'routine',
      routine.startTime || '',
      routine.endTime || '',
      days.join('-')
    ].join('|')

  return {
    ...routine,
    id: String(stableId),
    days,
    completedDates: Array.isArray(routine.completedDates)
      ? routine.completedDates
      : []
  }
}

const getRoutineDayLabels = days => {
  const selectedDays = Array.isArray(days) ? days : []

  return DAYS.filter(day => selectedDays.includes(day.value)).map(
    day => day.short
  )
}

function DailyRoutine () {
  const { activeTheme } = useTheme()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [accountId, setAccountId] = useState(getStoredAccountId)

  const [routines, setRoutines] = useState([])
  const [selectedDay, setSelectedDay] = useState(getDayNumber(new Date()))
  const [selectedDate, setSelectedDate] = useState(todayKey())

  const [showRoutineModal, setShowRoutineModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showTemplateModal, setShowTemplateModal] = useState(false)

  const [editingRoutine, setEditingRoutine] = useState(null)
  const [deletingRoutine, setDeletingRoutine] = useState(null)

  const [form, setForm] = useState(createEmptyForm)
  const [message, setMessage] = useState(null)

  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('All')
  const [activeTemplate, setActiveTemplate] = useState(null)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false)

  const [isOfflineMode, setIsOfflineMode] = useState(!navigator.onLine)
  const [hasLoadedRoutines, setHasLoadedRoutines] = useState(false)

  const showMessage = (type, title, description) => {
    setMessage({ type, title, description })
  }

  const isCurrentAccount = () => {
    return getStoredAccountId() === accountId
  }

  /*
    Detect account changes from another browser tab.
  */
  useEffect(() => {
    const handleStorageChange = event => {
      if (
        event.key === 'userData' ||
        event.key === 'userToken' ||
        event.key === null
      ) {
        setAccountId(getStoredAccountId())
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  /*
    Offline cache loader.

    Cached routines are read-only. No routine data is stored in
    localStorage; IndexedDB is used with account-wise separation.
  */
  useEffect(() => {
    let active = true

    const loadOfflineRoutines = async () => {
      try {
        const cachedRoutines = await getDailyRoutinesOffline(accountId)

        if (!active || getStoredAccountId() !== accountId) return

        setRoutines(
          Array.isArray(cachedRoutines)
            ? cachedRoutines.map(normalizeRoutine)
            : []
        )
      } catch (error) {
        console.error('Unable to load offline routines:', error)

        if (active && getStoredAccountId() === accountId) {
          setRoutines([])
        }
      } finally {
        if (active && getStoredAccountId() === accountId) {
          setHasLoadedRoutines(true)
          setIsLoading(false)
        }
      }
    }

    const fetchRoutines = async () => {
      setIsOfflineMode(!navigator.onLine)

      if (!navigator.onLine) {
        await loadOfflineRoutines()
        return
      }

      try {
        const response = await API.get('/daily-routines')
        const serverRoutines = (response.data.routines || []).map(
          normalizeRoutine
        )

        if (!active || getStoredAccountId() !== accountId) return

        setRoutines(serverRoutines)
        setIsOfflineMode(false)
        setHasLoadedRoutines(true)

        try {
          await saveDailyRoutinesOffline(accountId, serverRoutines)
        } catch (cacheError) {
          console.warn('Unable to cache daily routines:', cacheError)
        }
      } catch (error) {
        console.error('Daily routine fetch failed:', error)

        if (!active || getStoredAccountId() !== accountId) return

        if (!navigator.onLine || !error.response) {
          setIsOfflineMode(true)
          await loadOfflineRoutines()
        } else {
          showMessage(
            'error',
            'Unable to load routines',
            error.response?.data?.message ||
              'Please check your connection and try again.'
          )
          setHasLoadedRoutines(true)
        }
      } finally {
        if (active && getStoredAccountId() === accountId) {
          setIsLoading(false)
        }
      }
    }

    const handleOffline = async () => {
      if (!active) return

      setIsOfflineMode(true)
      await loadOfflineRoutines()
    }

    const handleOnline = async () => {
      if (!active) return

      setIsOfflineMode(false)
      setIsLoading(true)

      try {
        const response = await API.get('/daily-routines')
        const serverRoutines = (response.data.routines || []).map(
          normalizeRoutine
        )

        if (!active || getStoredAccountId() !== accountId) return

        setRoutines(serverRoutines)
        setIsOfflineMode(false)
        setHasLoadedRoutines(true)

        await saveDailyRoutinesOffline(accountId, serverRoutines)
      } catch (error) {
        console.error('Unable to refresh routines after reconnect:', error)

        if (!active || getStoredAccountId() !== accountId) return

        if (!navigator.onLine || !error.response) {
          setIsOfflineMode(true)
          await loadOfflineRoutines()
        } else {
          showMessage(
            'error',
            'Unable to refresh routines',
            error.response?.data?.message ||
              'Your previously loaded routines are still available.'
          )
        }
      } finally {
        if (active && getStoredAccountId() === accountId) {
          setIsLoading(false)
        }
      }
    }

    setRoutines([])
    setHasLoadedRoutines(false)
    setIsLoading(true)

    setEditingRoutine(null)
    setDeletingRoutine(null)
    setShowRoutineModal(false)
    setShowDeleteModal(false)
    setShowTemplateModal(false)
    setMessage(null)

    fetchRoutines()

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      active = false
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [accountId])

  /*
    Keep the latest successfully loaded routines in IndexedDB.
    Do not write to cache while offline.
  */
  useEffect(() => {
    if (!hasLoadedRoutines || isOfflineMode) return
    if (!isCurrentAccount()) return

    saveDailyRoutinesOffline(accountId, routines).catch(error => {
      console.warn('Unable to update daily routine cache:', error)
    })
  }, [routines, accountId, hasLoadedRoutines, isOfflineMode])

  const selectedDateObject = useMemo(() => {
    const [year, month, day] = selectedDate.split('-').map(Number)

    return new Date(year, month - 1, day)
  }, [selectedDate])

  const selectedDayRoutines = useMemo(() => {
    return routines
      .filter(
        routine =>
          Array.isArray(routine.days) && routine.days.includes(selectedDay)
      )
      .filter(routine => {
        const matchesSearch = (routine.title || '')
          .toLowerCase()
          .includes(search.toLowerCase())

        const matchesCategory =
          filterCategory === 'All' || routine.category === filterCategory

        return matchesSearch && matchesCategory
      })
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
  }, [routines, selectedDay, search, filterCategory])

  const completedCount = useMemo(() => {
    return selectedDayRoutines.filter(routine =>
      routine.completedDates?.includes(selectedDate)
    ).length
  }, [selectedDayRoutines, selectedDate])

  const progress = selectedDayRoutines.length
    ? Math.round((completedCount / selectedDayRoutines.length) * 100)
    : 0

  const totalMinutes = selectedDayRoutines.reduce((total, routine) => {
    const duration =
      timeToMinutes(routine.endTime) - timeToMinutes(routine.startTime)

    return total + Math.max(0, duration)
  }, 0)

  const upcomingRoutine = useMemo(() => {
    if (selectedDate !== todayKey()) return null

    const currentMinutes = new Date().getHours() * 60 + new Date().getMinutes()

    return selectedDayRoutines.find(
      routine =>
        timeToMinutes(routine.startTime) > currentMinutes &&
        !routine.completedDates?.includes(selectedDate)
    )
  }, [selectedDayRoutines, selectedDate])

  const weekDays = useMemo(() => {
    const mondayOffset = (selectedDateObject.getDay() + 6) % 7
    const monday = new Date(selectedDateObject)

    monday.setDate(selectedDateObject.getDate() - mondayOffset)

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday)

      date.setDate(monday.getDate() + index)

      return {
        date,
        key: getDateKey(date),
        day: date.getDay(),
        short: DAYS.find(item => item.value === date.getDay())?.short
      }
    })
  }, [selectedDateObject])

  const getDayStats = day => {
    return routines.filter(
      routine => Array.isArray(routine.days) && routine.days.includes(day)
    ).length
  }

  const checkConflict = (newRoutine, excludeId = null) => {
    const newStart = timeToMinutes(newRoutine.startTime)
    const newEnd = timeToMinutes(newRoutine.endTime)

    return routines.find(routine => {
      if (routine.id === excludeId) return false

      const routineDays = Array.isArray(routine.days) ? routine.days : []
      const sharesDay = routineDays.some(day => newRoutine.days.includes(day))

      if (!sharesDay) return false

      const existingStart = timeToMinutes(routine.startTime)
      const existingEnd = timeToMinutes(routine.endTime)

      return newStart < existingEnd && newEnd > existingStart
    })
  }

  const openAddModal = () => {
    if (isOfflineMode) return

    setEditingRoutine(null)
    setForm({
      ...createEmptyForm(),
      days: [selectedDay]
    })
    setShowRoutineModal(true)
  }

  const openEditModal = routine => {
    if (isOfflineMode) return

    setEditingRoutine(routine)
    setForm({
      title: routine.title,
      category: routine.category,
      startTime: routine.startTime,
      endTime: routine.endTime,
      days: [...routine.days],
      description: routine.description || ''
    })
    setShowRoutineModal(true)
  }

  const closeRoutineModal = () => {
    setShowRoutineModal(false)
    setEditingRoutine(null)
    setForm(createEmptyForm())
  }

  const toggleFormDay = day => {
    setForm(previous => {
      const isSelected = previous.days.includes(day)

      return {
        ...previous,
        days: isSelected
          ? previous.days.filter(item => item !== day)
          : [...previous.days, day].sort((a, b) => {
              const orderA = a === 0 ? 7 : a
              const orderB = b === 0 ? 7 : b

              return orderA - orderB
            })
      }
    })
  }

  const handleSaveRoutine = async event => {
    event.preventDefault()

    if (isOfflineMode || !navigator.onLine) {
      showMessage(
        'warning',
        'Offline mode',
        'You can view routines offline. Reconnect to add or edit routines.'
      )
      return
    }

    if (!isCurrentAccount()) {
      showMessage(
        'warning',
        'Account changed',
        'Please refresh the page before saving this routine.'
      )
      return
    }

    if (isSaving) return

    if (!form.title.trim()) {
      showMessage(
        'error',
        'Routine name required',
        'Please enter a name for your routine.'
      )
      return
    }

    if (!form.days.length) {
      showMessage(
        'error',
        'Select routine days',
        'Choose at least one day for this routine.'
      )
      return
    }

    if (timeToMinutes(form.endTime) <= timeToMinutes(form.startTime)) {
      showMessage(
        'error',
        'Invalid time range',
        'End time must be later than start time.'
      )
      return
    }

    const conflict = checkConflict(form, editingRoutine?.id)

    if (conflict) {
      showMessage(
        'warning',
        'Time conflict detected',
        `"${conflict.title}" already exists during this time on at least one selected day. Choose another time or day.`
      )
      return
    }

    const payload = {
      title: form.title.trim(),
      category: form.category,
      startTime: form.startTime,
      endTime: form.endTime,
      days: [...form.days],
      description: form.description || '',
      completedDates: editingRoutine?.completedDates || []
    }

    setIsSaving(true)

    try {
      if (editingRoutine) {
        const response = await API.put(
          `/daily-routines/${editingRoutine.id}`,
          payload
        )

        if (!isCurrentAccount()) return

        const updated = normalizeRoutine(response.data.routine)

        setRoutines(previous =>
          previous.map(item => (item.id === editingRoutine.id ? updated : item))
        )

        showMessage(
          'success',
          'Routine updated',
          'Your routine and selected days have been updated successfully.'
        )
      } else {
        const response = await API.post('/daily-routines', payload)

        if (!isCurrentAccount()) return

        const created = normalizeRoutine(response.data.routine)

        setRoutines(previous => [...previous, created])

        showMessage(
          'success',
          'Routine created',
          'Your new routine has been added.'
        )
      }

      closeRoutineModal()
    } catch (error) {
      if (!isCurrentAccount()) return

      const status = error.response?.status

      showMessage(
        status === 409 ? 'warning' : 'error',
        status === 409 ? 'Time conflict detected' : 'Unable to save routine',
        error.response?.data?.message || 'Please try again.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const toggleCompletion = async routine => {
    if (isOfflineMode || !navigator.onLine) {
      showMessage(
        'warning',
        'Offline mode',
        'Routine completion can be updated when your internet connection is restored.'
      )
      return
    }

    if (!isCurrentAccount()) return

    const completedDates = routine.completedDates || []
    const alreadyCompleted = completedDates.includes(selectedDate)

    const nextDates = alreadyCompleted
      ? completedDates.filter(date => date !== selectedDate)
      : [...completedDates, selectedDate]

    try {
      const response = await API.put(`/daily-routines/${routine.id}`, {
        completedDates: nextDates
      })

      if (!isCurrentAccount()) return

      const updated = normalizeRoutine(response.data.routine)

      setRoutines(previous =>
        previous.map(item => (item.id === routine.id ? updated : item))
      )
    } catch (error) {
      if (!isCurrentAccount()) return

      showMessage(
        'error',
        'Unable to update progress',
        error.response?.data?.message || 'Please try again.'
      )
    }
  }

  const confirmDelete = routine => {
    if (isOfflineMode) return

    setDeletingRoutine(routine)
    setShowDeleteModal(true)
  }

  const handleDeleteRoutine = async () => {
    if (isOfflineMode || !navigator.onLine) return
    if (!deletingRoutine || isDeleting) return

    if (!isCurrentAccount()) {
      showMessage(
        'warning',
        'Account changed',
        'Please refresh the page before deleting a routine.'
      )
      return
    }

    setIsDeleting(true)

    try {
      await API.delete(`/daily-routines/${deletingRoutine.id}`)

      if (!isCurrentAccount()) return

      setRoutines(previous =>
        previous.filter(item => item.id !== deletingRoutine.id)
      )

      setShowDeleteModal(false)
      setDeletingRoutine(null)

      showMessage(
        'success',
        'Routine deleted',
        'The routine has been removed from all selected days.'
      )
    } catch (error) {
      if (!isCurrentAccount()) return

      showMessage(
        'error',
        'Unable to delete routine',
        error.response?.data?.message || 'Please try again.'
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const applyTemplate = async template => {
    if (isOfflineMode || !navigator.onLine) {
      showMessage(
        'warning',
        'Offline mode',
        'Reconnect to the internet to apply a routine template.'
      )
      return
    }

    if (isApplyingTemplate) return

    if (!isCurrentAccount()) {
      showMessage(
        'warning',
        'Account changed',
        'Please refresh the page before applying a template.'
      )
      return
    }

    const templateRoutines = template.routines.map(item => ({
      title: item[0],
      category: item[1],
      startTime: item[2],
      endTime: item[3],
      days: [1, 2, 3, 4, 5, 6, 0],
      description: '',
      completedDates: []
    }))

    const combined = [...routines]

    for (const candidate of templateRoutines) {
      const candidateStart = timeToMinutes(candidate.startTime)
      const candidateEnd = timeToMinutes(candidate.endTime)

      const conflict = combined.find(existing => {
        const existingDays = Array.isArray(existing.days) ? existing.days : []

        if (!existingDays.some(day => candidate.days.includes(day))) {
          return false
        }

        return (
          candidateStart < timeToMinutes(existing.endTime) &&
          candidateEnd > timeToMinutes(existing.startTime)
        )
      })

      if (conflict) {
        showMessage(
          'warning',
          'Template has time conflicts',
          `"${candidate.title}" overlaps with "${conflict.title}". Remove or edit conflicting routines first.`
        )
        return
      }

      combined.push({
        ...candidate,
        id: `temporary-${candidate.title}`
      })
    }

    setIsApplyingTemplate(true)

    try {
      const createdRoutines = []

      for (const payload of templateRoutines) {
        if (!isCurrentAccount()) return

        const response = await API.post('/daily-routines', payload)

        if (!isCurrentAccount()) return

        createdRoutines.push(normalizeRoutine(response.data.routine))
      }

      setRoutines(previous => [...previous, ...createdRoutines])

      setShowTemplateModal(false)
      setActiveTemplate(null)

      showMessage(
        'success',
        'Template added',
        `${template.name} has been added to your weekly routine.`
      )
    } catch (error) {
      if (!isCurrentAccount()) return

      try {
        const response = await API.get('/daily-routines')

        if (isCurrentAccount()) {
          setRoutines((response.data.routines || []).map(normalizeRoutine))
        }
      } catch (refreshError) {
        console.error(
          'Failed to refresh routines after template error:',
          refreshError
        )
      }

      const status = error.response?.status

      showMessage(
        status === 409 ? 'warning' : 'error',
        'Template could not be fully added',
        error.response?.data?.message ||
          'Please try again. Any routines already saved remain in your account.'
      )
    } finally {
      setIsApplyingTemplate(false)
    }
  }

  const changeDate = direction => {
    const nextDate = new Date(selectedDateObject)

    nextDate.setDate(nextDate.getDate() + direction)

    setSelectedDate(getDateKey(nextDate))
    setSelectedDay(nextDate.getDay())
  }

  const goToToday = () => {
    setSelectedDate(todayKey())
    setSelectedDay(getDayNumber(new Date()))
  }

  const getRoutineStatus = routine => {
    if (routine.completedDates?.includes(selectedDate)) {
      return 'completed'
    }

    if (selectedDate < todayKey()) return 'missed'
    if (selectedDate > todayKey()) return 'upcoming'

    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    const start = timeToMinutes(routine.startTime)
    const end = timeToMinutes(routine.endTime)

    if (currentMinutes > end) return 'missed'

    if (currentMinutes >= start && currentMinutes <= end) {
      return 'ongoing'
    }

    return 'upcoming'
  }

  const getStatusLabel = status => {
    const labels = {
      completed: 'Completed',
      missed: 'Missed',
      upcoming: 'Upcoming',
      ongoing: 'In progress'
    }

    return labels[status] || status
  }

  const studentName = localStorage.getItem('userName') || 'Student'

  return (
    <div
      className={`dashboard-layout daily-routine-layout ${
        activeTheme === 'dark' ? 'theme-dark' : 'theme-light'
      }`}
      data-theme={activeTheme}
    >
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <main className='dashboard-main'>
        <DashboardNavbar
          setSidebarOpen={setSidebarOpen}
          studentName={studentName}
        />

        <div className='dashboard-content daily-routine-page'>
          {isOfflineMode && (
            <div
              role='status'
              style={{
                padding: '12px 16px',
                marginBottom: '18px',
                borderRadius: '10px',
                background: 'rgba(233, 120, 96, 0.10)',
                border: '1px solid rgba(233, 120, 96, 0.25)',
                color: 'var(--text-primary, #333)',
                fontSize: '14px'
              }}
            >
              <strong>You're offline.</strong> Showing saved routines in
              read-only mode. Reconnect to add, edit, delete or update progress.
            </div>
          )}

          {isLoading && (
            <div className='routine-loading-state' role='status'>
              Loading your routines...
            </div>
          )}

          {!isLoading && routines.length === 0 && (
            <div className='routine-account-empty-hint'>
              {isOfflineMode
                ? 'No saved routines are available offline. Connect to the internet to load your routines.'
                : 'Your routine list is empty. Create a routine or choose a template to get started.'}
            </div>
          )}

          <motion.div
            className='daily-routine-heading'
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div>
              <span className='routine-eyebrow'>
                <Sparkles size={15} />
                BUILD BETTER HABITS
              </span>

              <h1>Daily Routine</h1>

              <p>
                Create a healthy structure for your day and stay consistent.
              </p>
            </div>

            <div className='routine-header-actions'>
              <button
                className='routine-template-button'
                onClick={() => !isOfflineMode && setShowTemplateModal(true)}
                disabled={isOfflineMode || isLoading || isApplyingTemplate}
                title={isOfflineMode ? 'Available when online' : 'Use template'}
              >
                <Sparkles size={17} />
                Use Template
              </button>

              <button
                className='routine-primary-button'
                onClick={openAddModal}
                disabled={isOfflineMode || isLoading}
                title={isOfflineMode ? 'Available when online' : 'Add routine'}
              >
                <Plus size={18} />
                Add Routine
              </button>
            </div>
          </motion.div>

          <section className='routine-overview-grid'>
            <motion.div className='routine-stat-card' whileHover={{ y: -4 }}>
              <div className='routine-stat-icon coral'>
                <Activity size={21} />
              </div>

              <div>
                <span>Today's activities</span>
                <strong>{selectedDayRoutines.length}</strong>
                <small>Planned routine blocks</small>
              </div>
            </motion.div>

            <motion.div className='routine-stat-card' whileHover={{ y: -4 }}>
              <div className='routine-stat-icon teal'>
                <CheckCircle2 size={21} />
              </div>

              <div>
                <span>Completed</span>
                <strong>
                  {completedCount}/{selectedDayRoutines.length}
                </strong>
                <small>Activities completed</small>
              </div>
            </motion.div>

            <motion.div className='routine-stat-card' whileHover={{ y: -4 }}>
              <div className='routine-stat-icon purple'>
                <Clock3 size={21} />
              </div>

              <div>
                <span>Planned time</span>
                <strong>
                  {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
                </strong>
                <small>Total routine duration</small>
              </div>
            </motion.div>

            <motion.div className='routine-stat-card' whileHover={{ y: -4 }}>
              <div className='routine-stat-icon orange'>
                <Flame size={21} />
              </div>

              <div>
                <span>Daily progress</span>
                <strong>{progress}%</strong>
                <small>Keep your consistency</small>
              </div>
            </motion.div>
          </section>

          <section className='routine-progress-panel'>
            <div className='routine-progress-top'>
              <div>
                <span className='routine-section-kicker'>
                  YOUR DAILY CONSISTENCY
                </span>

                <h2>You're making progress!</h2>

                <p>Small habits repeated daily create meaningful change.</p>
              </div>

              <div className='routine-progress-number'>{progress}%</div>
            </div>

            <div className='routine-progress-track'>
              <motion.div
                className='routine-progress-fill'
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.7 }}
              />
            </div>

            <div className='routine-progress-footer'>
              <span>{completedCount} completed</span>

              <span>
                {Math.max(0, selectedDayRoutines.length - completedCount)}{' '}
                remaining
              </span>
            </div>
          </section>

          {upcomingRoutine && (
            <motion.section
              className='routine-upcoming-panel'
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className='routine-upcoming-icon'>
                <AlarmClock size={23} />
              </div>

              <div className='routine-upcoming-info'>
                <span>NEXT UP</span>

                <h3>{upcomingRoutine.title}</h3>

                <p>
                  Starts at {formatTime(upcomingRoutine.startTime)}
                  {' · '}
                  {getDuration(
                    upcomingRoutine.startTime,
                    upcomingRoutine.endTime
                  )}
                </p>
              </div>

              <div className='routine-upcoming-time'>
                {formatTime(upcomingRoutine.startTime)}
              </div>
            </motion.section>
          )}

          <section className='routine-planner-section'>
            <div className='routine-section-header'>
              <div>
                <span className='routine-section-kicker'>YOUR WEEKLY PLAN</span>

                <h2>Routine planner</h2>

                <p>Select a day to see your planned routine.</p>
              </div>

              <div className='routine-date-controls'>
                <button
                  onClick={() => changeDate(-1)}
                  aria-label='Previous day'
                >
                  <ChevronLeft size={19} />
                </button>

                <button className='routine-today-button' onClick={goToToday}>
                  Today
                </button>

                <button onClick={() => changeDate(1)} aria-label='Next day'>
                  <ChevronRight size={19} />
                </button>
              </div>
            </div>

            <div className='routine-week-strip'>
              {weekDays.map(item => (
                <button
                  key={item.key}
                  className={`routine-week-day ${
                    selectedDate === item.key ? 'active' : ''
                  }`}
                  onClick={() => {
                    setSelectedDate(item.key)
                    setSelectedDay(item.day)
                  }}
                >
                  <span>{item.short}</span>

                  <strong>{item.date.getDate()}</strong>

                  <small>{getDayStats(item.day)} routines</small>

                  {item.key === todayKey() && <i />}
                </button>
              ))}
            </div>

            <div className='routine-list-toolbar'>
              <div className='routine-selected-date'>
                <h3>
                  {selectedDateObject.toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long'
                  })}
                </h3>

                <span>{selectedDayRoutines.length} planned activities</span>
              </div>

              <div className='routine-filters'>
                <div className='routine-search'>
                  <input
                    type='text'
                    placeholder='Search routine...'
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                  />
                </div>

                <select
                  value={filterCategory}
                  onChange={event => setFilterCategory(event.target.value)}
                >
                  <option value='All'>All categories</option>

                  {CATEGORIES.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className='routine-timeline'>
              {selectedDayRoutines.length ? (
                selectedDayRoutines.map((routine, index) => {
                  const Icon = ICONS[routine.category] || Activity
                  const status = getRoutineStatus(routine)
                  const completed = status === 'completed'
                  const routineDays = getRoutineDayLabels(routine.days)

                  return (
                    <motion.article
                      className={`routine-item ${
                        completed ? 'is-completed' : ''
                      }`}
                      key={routine.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.035 }}
                    >
                      <div className='routine-time-column'>
                        <strong>{formatTime(routine.startTime)}</strong>

                        <span>{formatTime(routine.endTime)}</span>
                      </div>

                      <div
                        className='routine-timeline-marker'
                        style={{
                          '--routine-color': COLORS[routine.category]
                        }}
                      >
                        <span />
                      </div>

                      <div
                        className='routine-activity-card'
                        style={{
                          '--routine-color': COLORS[routine.category]
                        }}
                      >
                        <div className='routine-activity-icon'>
                          <Icon size={20} />
                        </div>

                        <div className='routine-activity-content'>
                          <div className='routine-activity-title-row'>
                            <h4>{routine.title}</h4>

                            <span className={`routine-status ${status}`}>
                              {getStatusLabel(status)}
                            </span>
                          </div>

                          <p>{routine.description || routine.category}</p>

                          <div className='routine-activity-meta'>
                            <span>{routine.category}</span>

                            <span>
                              {getDuration(routine.startTime, routine.endTime)}
                            </span>

                            <span>
                              {routine.days.length === 7
                                ? 'Every day'
                                : `${routine.days.length} days/week`}
                            </span>
                          </div>

                          <div className='routine-card-days'>
                            <span className='routine-card-days-label'>
                              <RotateCcw size={12} />
                              Repeats:
                            </span>

                            <div className='routine-card-day-list'>
                              {routineDays.map(day => (
                                <span
                                  key={`${routine.id}-${day}`}
                                  className='routine-card-day-chip'
                                >
                                  {day}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className='routine-activity-actions'>
                          <button
                            className={`routine-complete-button ${
                              completed ? 'done' : ''
                            }`}
                            onClick={() => toggleCompletion(routine)}
                            disabled={isOfflineMode}
                            title={
                              isOfflineMode
                                ? 'Available when online'
                                : completed
                                ? 'Mark as incomplete'
                                : 'Mark as complete'
                            }
                          >
                            <Check size={17} />
                          </button>

                          <button
                            onClick={() => openEditModal(routine)}
                            disabled={isOfflineMode}
                            title={
                              isOfflineMode
                                ? 'Available when online'
                                : 'Edit routine'
                            }
                          >
                            <Edit3 size={16} />
                          </button>

                          <button
                            className='delete'
                            onClick={() => confirmDelete(routine)}
                            disabled={isOfflineMode}
                            title={
                              isOfflineMode
                                ? 'Available when online'
                                : 'Delete routine'
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  )
                })
              ) : (
                <div className='routine-empty-state'>
                  <div>
                    <Sun size={30} />
                  </div>

                  <h3>No routines planned</h3>

                  <p>
                    {isOfflineMode
                      ? 'No saved routines are available for this day.'
                      : 'Add a routine or choose a ready-made template to organize this day.'}
                  </p>

                  {!isOfflineMode && (
                    <button
                      className='routine-primary-button'
                      onClick={openAddModal}
                    >
                      <Plus size={17} />
                      Create routine
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          <section className='routine-bottom-grid'>
            <div className='routine-tips-card'>
              <div className='routine-tips-icon'>
                <Sparkles size={20} />
              </div>

              <div>
                <span className='routine-section-kicker'>
                  A LITTLE REMINDER
                </span>

                <h3>Consistency over perfection</h3>

                <p>
                  You don't need a perfect day. Just keep showing up for the
                  habits that matter to you.
                </p>
              </div>
            </div>

            <div className='routine-quick-card'>
              <div className='routine-quick-icon'>
                <RotateCcw size={20} />
              </div>

              <div>
                <span className='routine-section-kicker'>ROUTINE SUMMARY</span>

                <h3>{routines.length} active routine blocks</h3>

                <p>
                  Your routine repeats automatically on the days you selected.
                  Completion is tracked separately for each date.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <AnimatePresence>
        {/* ADD / EDIT ROUTINE MODAL */}
        {showRoutineModal && !isOfflineMode && (
          <motion.div
            className='routine-modal-backdrop'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                closeRoutineModal()
              }
            }}
          >
            <motion.div
              className='routine-modal'
              initial={{
                opacity: 0,
                y: 25,
                scale: 0.97
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1
              }}
              exit={{
                opacity: 0,
                y: 15,
                scale: 0.98
              }}
            >
              <div className='routine-modal-header'>
                <div>
                  <span className='routine-section-kicker'>
                    {editingRoutine
                      ? 'UPDATE YOUR PLAN'
                      : 'BUILD A BETTER HABIT'}
                  </span>

                  <h2>{editingRoutine ? 'Edit Routine' : 'Add New Routine'}</h2>

                  <p>Set a time and choose the days this routine repeats.</p>
                </div>

                <button onClick={closeRoutineModal}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveRoutine}>
                <label className='routine-form-field'>
                  <span>Routine name</span>

                  <input
                    type='text'
                    placeholder='e.g. Morning study session'
                    value={form.title}
                    onChange={event =>
                      setForm({
                        ...form,
                        title: event.target.value
                      })
                    }
                    maxLength={70}
                    autoFocus
                    required
                  />
                </label>

                <label className='routine-form-field'>
                  <span>Category</span>

                  <select
                    value={form.category}
                    onChange={event =>
                      setForm({
                        ...form,
                        category: event.target.value
                      })
                    }
                  >
                    {CATEGORIES.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <div className='routine-time-fields'>
                  <label className='routine-form-field'>
                    <span>Start time</span>

                    <input
                      type='time'
                      value={form.startTime}
                      onChange={event =>
                        setForm({
                          ...form,
                          startTime: event.target.value
                        })
                      }
                      required
                    />
                  </label>

                  <label className='routine-form-field'>
                    <span>End time</span>

                    <input
                      type='time'
                      value={form.endTime}
                      onChange={event =>
                        setForm({
                          ...form,
                          endTime: event.target.value
                        })
                      }
                      required
                    />
                  </label>
                </div>

                <div className='routine-form-field'>
                  <span>Repeat on</span>

                  <div className='routine-day-picker'>
                    {DAYS.map(day => {
                      const isSelected = form.days.includes(day.value)

                      return (
                        <button
                          type='button'
                          key={day.value}
                          className={isSelected ? 'selected' : ''}
                          aria-pressed={isSelected}
                          onClick={() => toggleFormDay(day.value)}
                          style={{
                            background: isSelected
                              ? 'var(--primary, #E97860)'
                              : 'var(--card-bg, #FFFFFF)',
                            color: isSelected
                              ? '#FFFFFF'
                              : 'var(--text-secondary, #77717B)',
                            borderColor: isSelected
                              ? 'var(--primary, #E97860)'
                              : 'var(--border-color, #EDDFD8)',
                            boxShadow: isSelected
                              ? '0 5px 14px rgba(233, 120, 96, 0.25)'
                              : 'none',
                            transform: isSelected
                              ? 'translateY(-2px)'
                              : 'translateY(0)',
                            fontWeight: isSelected ? 700 : 500,
                            transition: 'all 0.2s ease'
                          }}
                        >
                          {isSelected && <Check size={13} strokeWidth={3} />}

                          {day.short}
                        </button>
                      )
                    })}
                  </div>

                  <div className='routine-selected-days-feedback'>
                    {form.days.length > 0 ? (
                      <>
                        <CheckCircle2 size={15} />

                        <span>
                          {form.days.length}{' '}
                          {form.days.length === 1 ? 'day' : 'days'} selected:
                        </span>

                        <strong>
                          {getRoutineDayLabels(form.days).join(', ')}
                        </strong>
                      </>
                    ) : (
                      <>
                        <Activity size={15} />

                        <span>Please select at least one day.</span>
                      </>
                    )}
                  </div>
                </div>

                <label className='routine-form-field'>
                  <span>
                    Description <small>(optional)</small>
                  </span>

                  <textarea
                    rows='3'
                    placeholder='Add a short note about this routine...'
                    value={form.description}
                    onChange={event =>
                      setForm({
                        ...form,
                        description: event.target.value
                      })
                    }
                    maxLength={180}
                  />
                </label>

                <div className='routine-modal-actions'>
                  <button
                    type='button'
                    className='routine-cancel-button'
                    onClick={closeRoutineModal}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>

                  <button
                    type='submit'
                    className='routine-primary-button'
                    disabled={isSaving || isOfflineMode}
                  >
                    <Save size={17} />

                    {isSaving
                      ? 'Saving...'
                      : editingRoutine
                      ? 'Save Changes'
                      : 'Create Routine'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {showDeleteModal && !isOfflineMode && (
          <motion.div
            className='routine-modal-backdrop'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className='routine-confirm-modal'
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
            >
              <div className='routine-confirm-icon'>
                <Trash2 size={24} />
              </div>

              <h2>Delete this routine?</h2>

              <p>
                {deletingRoutine?.title} will be removed from all selected days.
              </p>

              <div className='routine-modal-actions'>
                <button
                  className='routine-cancel-button'
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                >
                  Keep Routine
                </button>

                <button
                  className='routine-delete-confirm'
                  onClick={handleDeleteRoutine}
                  disabled={isDeleting || isOfflineMode}
                >
                  <Trash2 size={16} />
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* TEMPLATE MODAL */}
        {showTemplateModal && !isOfflineMode && (
          <motion.div
            className='routine-modal-backdrop'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setShowTemplateModal(false)
              }
            }}
          >
            <motion.div
              className='routine-template-modal'
              initial={{
                opacity: 0,
                y: 22,
                scale: 0.97
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1
              }}
              exit={{
                opacity: 0,
                y: 15
              }}
            >
              <div className='routine-modal-header'>
                <div>
                  <span className='routine-section-kicker'>
                    GET STARTED QUICKLY
                  </span>

                  <h2>Choose a routine template</h2>

                  <p>Start with a structure and customize it later.</p>
                </div>

                <button onClick={() => setShowTemplateModal(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className='routine-template-list'>
                {TEMPLATES.map(template => {
                  const Icon = template.icon

                  return (
                    <button
                      className={`routine-template-option ${
                        activeTemplate === template.id ? 'selected' : ''
                      }`}
                      key={template.id}
                      onClick={() => setActiveTemplate(template.id)}
                    >
                      <div className='routine-template-option-icon'>
                        <Icon size={22} />
                      </div>

                      <div>
                        <strong>{template.name}</strong>

                        <span>{template.description}</span>

                        <small>
                          {template.routines.length} routine activities
                        </small>
                      </div>

                      <span className='routine-template-radio'>
                        {activeTemplate === template.id && <Check size={14} />}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className='routine-modal-actions'>
                <button
                  className='routine-cancel-button'
                  onClick={() => setShowTemplateModal(false)}
                  disabled={isApplyingTemplate}
                >
                  Cancel
                </button>

                <button
                  className='routine-primary-button'
                  disabled={!activeTemplate || isApplyingTemplate}
                  onClick={() => {
                    const selectedTemplate = TEMPLATES.find(
                      item => item.id === activeTemplate
                    )

                    if (selectedTemplate) {
                      applyTemplate(selectedTemplate)
                    }
                  }}
                >
                  <Plus size={17} />
                  {isApplyingTemplate ? 'Adding...' : 'Add Template'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* SUCCESS / ERROR / WARNING MESSAGE MODAL */}
        {message && (
          <motion.div
            className='routine-message-backdrop'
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
              className='routine-message-modal'
              initial={{
                opacity: 0,
                y: 18,
                scale: 0.97
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1
              }}
              exit={{
                opacity: 0,
                y: 12
              }}
            >
              <div className={`routine-message-icon ${message.type}`}>
                {message.type === 'success' ? (
                  <CheckCircle2 size={25} />
                ) : message.type === 'warning' ? (
                  <Activity size={25} />
                ) : (
                  <X size={25} />
                )}
              </div>

              <h3>{message.title}</h3>

              <p>{message.description}</p>

              <button
                className='routine-primary-button'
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

export default DailyRoutine
