import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Sun,
  Moon,
  Dumbbell,
  BookOpen,
  Coffee,
  Utensils,
  Heart,
  Plus,
  Clock,
  Edit3,
  Trash2,
  X,
  Check,
  CheckCircle2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Flame,
  Sparkles,
  RotateCcw,
  AlarmClock,
  Activity
} from 'lucide-react-native'

import { useAppTheme } from '../../context/ThemeContext'
import API from '../../services/api'

const coral = '#E97860'
const teal = '#168F83'

const days = [
  { label: 'Sun', full: 'Sunday', value: 0 },
  { label: 'Mon', full: 'Monday', value: 1 },
  { label: 'Tue', full: 'Tuesday', value: 2 },
  { label: 'Wed', full: 'Wednesday', value: 3 },
  { label: 'Thu', full: 'Thursday', value: 4 },
  { label: 'Fri', full: 'Friday', value: 5 },
  { label: 'Sat', full: 'Saturday', value: 6 }
]

const categories = [
  'Morning',
  'Study',
  'Health',
  'Meals',
  'Break',
  'Personal',
  'Sleep'
]

const categoryColors = {
  Morning: '#E99B52',
  Study: '#168F83',
  Health: '#E97860',
  Meals: '#D69B42',
  Break: '#8C78C7',
  Personal: '#D47A9B',
  Sleep: '#6886C7'
}

const templates = {
  Student: [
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
  ],
  Healthy: [
    ['Wake up', 'Morning', '05:30', '06:00'],
    ['Yoga & stretching', 'Health', '06:00', '06:45'],
    ['Healthy breakfast', 'Meals', '07:30', '08:00'],
    ['Hydration break', 'Break', '10:30', '10:45'],
    ['Lunch', 'Meals', '13:00', '13:30'],
    ['Evening walk', 'Health', '17:00', '17:45'],
    ['Personal relaxation', 'Personal', '20:00', '21:00'],
    ['Sleep routine', 'Sleep', '22:00', '22:30']
  ],
  Focus: [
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

const getIcon = category => {
  switch (category) {
    case 'Study':
      return BookOpen
    case 'Health':
      return Dumbbell
    case 'Break':
      return Coffee
    case 'Sleep':
      return Moon
    case 'Meals':
      return Utensils
    case 'Personal':
      return Heart
    default:
      return Sun
  }
}

const getColor = category => categoryColors[category] || coral

const getErrorMessage = error =>
  error?.response?.data?.message ||
  error?.message ||
  'Something went wrong. Please try again.'

const getDateKey = date => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const todayKey = () => getDateKey(new Date())

const timeToMinutes = time => {
  if (!time || typeof time !== 'string') return 0
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const parseTime = value => {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return { hour: '07', minute: '00', period: 'AM' }
  }

  const [hours, minutes] = value.split(':').map(Number)

  return {
    hour: String(hours % 12 || 12).padStart(2, '0'),
    minute: String(minutes).padStart(2, '0'),
    period: hours >= 12 ? 'PM' : 'AM'
  }
}

const to24Hour = (hour, minute, period) => {
  let hours = Number(hour)

  if (period === 'AM' && hours === 12) hours = 0
  if (period === 'PM' && hours !== 12) hours += 12

  return `${String(hours).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

const displayTime = value => {
  const parsed = parseTime(value)
  return `${parsed.hour}:${parsed.minute} ${parsed.period}`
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

const mapRoutine = item => ({
  id: String(item._id || item.id),
  title: item.title,
  start: item.startTime,
  end: item.endTime,
  category: item.category,
  days: Array.isArray(item.days) ? item.days : [],
  description: item.description || '',
  completedDates: Array.isArray(item.completedDates) ? item.completedDates : []
})

const getRoutineStatus = (routine, selectedDate) => {
  if (routine.completedDates?.includes(selectedDate)) return 'completed'
  if (selectedDate < todayKey()) return 'missed'
  if (selectedDate > todayKey()) return 'upcoming'

  const now = new Date()
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  const start = timeToMinutes(routine.start)
  const end = timeToMinutes(routine.end)

  if (currentMinutes > end) return 'missed'
  if (currentMinutes >= start && currentMinutes <= end) return 'ongoing'
  return 'upcoming'
}

// ========================================
// TIME SELECTOR
// ========================================

function TimeSelector ({ label, value, onChange, colors }) {
  const initialTime = parseTime(value)

  const [hour, setHour] = useState(initialTime.hour)
  const [minute, setMinute] = useState(initialTime.minute)
  const [period, setPeriod] = useState(initialTime.period)

  const lastSentValue = useRef(value)

  useEffect(() => {
    if (value !== lastSentValue.current) {
      lastSentValue.current = value

      const parsed = parseTime(value)
      setHour(parsed.hour)
      setMinute(parsed.minute)
      setPeriod(parsed.period)
    }
  }, [value])

  const updateTime = (nextHour, nextMinute, nextPeriod) => {
    const h = Number(nextHour)
    const m = Number(nextMinute)

    if (
      !nextHour ||
      !nextMinute ||
      !Number.isInteger(h) ||
      !Number.isInteger(m) ||
      h < 1 ||
      h > 12 ||
      m < 0 ||
      m > 59
    ) {
      return
    }

    const newValue = to24Hour(
      String(h).padStart(2, '0'),
      String(m).padStart(2, '0'),
      nextPeriod
    )

    lastSentValue.current = newValue
    onChange(newValue)
  }

  const handleHourChange = input => {
    const cleaned = input.replace(/\D/g, '').slice(0, 2)
    setHour(cleaned)

    if (cleaned !== '') {
      updateTime(cleaned, minute, period)
    }
  }

  const handleMinuteChange = input => {
    const cleaned = input.replace(/\D/g, '').slice(0, 2)
    setMinute(cleaned)

    if (cleaned !== '') {
      updateTime(hour, cleaned, period)
    }
  }

  const handlePeriodChange = nextPeriod => {
    setPeriod(nextPeriod)
    updateTime(hour, minute, nextPeriod)
  }

  return (
    <View style={styles.timeSelectorContainer}>
      <Text style={[styles.inputLabel, { color: colors.text }]}>{label}</Text>

      <View style={styles.timeSelectorRow}>
        <View
          style={[
            styles.timeInputGroup,
            {
              backgroundColor: colors.input || colors.background,
              borderColor: colors.border
            }
          ]}
        >
          <TextInput
            value={hour}
            onChangeText={handleHourChange}
            keyboardType='number-pad'
            maxLength={2}
            selectTextOnFocus
            placeholder='07'
            placeholderTextColor={colors.muted}
            style={[styles.timeNumberInput, { color: colors.text }]}
          />

          <Text style={[styles.timeColon, { color: colors.text }]}>:</Text>

          <TextInput
            value={minute}
            onChangeText={handleMinuteChange}
            keyboardType='number-pad'
            maxLength={2}
            selectTextOnFocus
            placeholder='00'
            placeholderTextColor={colors.muted}
            style={[styles.timeNumberInput, { color: colors.text }]}
          />
        </View>

        <View
          style={[
            styles.timePeriodContainer,
            {
              backgroundColor: colors.background,
              borderColor: colors.border
            }
          ]}
        >
          {['AM', 'PM'].map(item => {
            const selected = period === item

            return (
              <TouchableOpacity
                key={item}
                onPress={() => handlePeriodChange(item)}
                style={[
                  styles.timePeriodButton,
                  selected && styles.timePeriodButtonActive
                ]}
              >
                <Text
                  style={[
                    styles.timePeriodText,
                    { color: selected ? '#FFFFFF' : colors.text }
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    </View>
  )
}

// ========================================
// DAILY ROUTINE SCREEN
// ========================================

export default function DailyRoutineScreen () {
  const { colors } = useAppTheme()

  const bg = colors.background
  const card = colors.card
  const text = colors.text
  const muted = colors.muted
  const border = colors.border

  const [routine, setRoutine] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false)

  const [selectedDate, setSelectedDate] = useState(todayKey())
  const selectedDay = new Date(`${selectedDate}T12:00:00`).getDay()

  const [modalVisible, setModalVisible] = useState(false)
  const [templateModalVisible, setTemplateModalVisible] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [title, setTitle] = useState('')
  const [start, setStart] = useState('07:00')
  const [end, setEnd] = useState('08:00')
  const [category, setCategory] = useState('Study')
  const [description, setDescription] = useState('')
  const [selectedDays, setSelectedDays] = useState([new Date().getDay()])

  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('All')

  const loadRoutine = async (showError = true) => {
    try {
      const response = await API.get('/daily-routines')
      const items = response.data?.routines || []
      setRoutine(items.map(mapRoutine))
    } catch (error) {
      if (showError) Alert.alert('Error', getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadRoutine()
  }, [])

  const changeDate = direction => {
    const nextDate = new Date(`${selectedDate}T12:00:00`)
    nextDate.setDate(nextDate.getDate() + direction)
    setSelectedDate(getDateKey(nextDate))
  }

  const goToToday = () => setSelectedDate(todayKey())

  const weekDays = useMemo(() => {
    const date = new Date(`${selectedDate}T12:00:00`)
    const mondayOffset = (date.getDay() + 6) % 7
    const monday = new Date(date)
    monday.setDate(date.getDate() - mondayOffset)

    return Array.from({ length: 7 }, (_, index) => {
      const item = new Date(monday)
      item.setDate(monday.getDate() + index)

      return {
        key: getDateKey(item),
        day: item.getDay(),
        date: item.getDate(),
        label: days[item.getDay()].label
      }
    })
  }, [selectedDate])

  const todayRoutine = useMemo(() => {
    return routine
      .filter(item => item.days.includes(selectedDay))
      .filter(item => {
        const matchesSearch = item.title
          .toLowerCase()
          .includes(search.trim().toLowerCase())

        const matchesCategory =
          filterCategory === 'All' || item.category === filterCategory

        return matchesSearch && matchesCategory
      })
      .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))
  }, [routine, selectedDay, search, filterCategory])

  const allDayRoutine = useMemo(() => {
    return routine
      .filter(item => item.days.includes(selectedDay))
      .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))
  }, [routine, selectedDay])

  const completedCount = allDayRoutine.filter(item =>
    item.completedDates.includes(selectedDate)
  ).length

  const activityCount = allDayRoutine.length

  const progress = activityCount
    ? Math.round((completedCount / activityCount) * 100)
    : 0

  const totalMinutes = allDayRoutine.reduce((total, item) => {
    return (
      total + Math.max(0, timeToMinutes(item.end) - timeToMinutes(item.start))
    )
  }, 0)

  const upcomingRoutine = useMemo(() => {
    if (selectedDate !== todayKey()) return null

    const currentMinutes = new Date().getHours() * 60 + new Date().getMinutes()

    return allDayRoutine.find(
      item =>
        timeToMinutes(item.start) > currentMinutes &&
        !item.completedDates.includes(selectedDate)
    )
  }, [allDayRoutine, selectedDate])

  const getDayStats = day =>
    routine.filter(item => item.days.includes(day)).length

  const openAddModal = () => {
    setEditingId(null)
    setTitle('')
    setStart('07:00')
    setEnd('08:00')
    setCategory('Study')
    setDescription('')
    setSelectedDays([selectedDay])
    setModalVisible(true)
  }

  const openEditModal = item => {
    setEditingId(item.id)
    setTitle(item.title)
    setStart(item.start)
    setEnd(item.end)
    setCategory(item.category)
    setDescription(item.description || '')
    setSelectedDays([...item.days])
    setModalVisible(true)
  }

  const closeModal = () => {
    setModalVisible(false)
    setEditingId(null)
  }

  const toggleDay = day => {
    setSelectedDays(previous =>
      previous.includes(day)
        ? previous.filter(value => value !== day)
        : [...previous, day]
    )
  }

  const checkConflict = (candidate, excludeId = null) => {
    return routine.find(item => {
      if (item.id === excludeId) return false

      const sharesDay = item.days.some(day => candidate.days.includes(day))
      if (!sharesDay) return false

      return (
        timeToMinutes(candidate.startTime) < timeToMinutes(item.end) &&
        timeToMinutes(candidate.endTime) > timeToMinutes(item.start)
      )
    })
  }

  const saveActivity = async () => {
    if (isSaving) return

    if (!title.trim()) {
      Alert.alert('Missing Details', 'Please enter an activity name.')
      return
    }

    if (!selectedDays.length) {
      Alert.alert('Select Days', 'Please select at least one day.')
      return
    }

    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/

    if (!timeRegex.test(start) || !timeRegex.test(end)) {
      Alert.alert('Invalid Time', 'Please enter a valid time.')
      return
    }

    if (timeToMinutes(end) <= timeToMinutes(start)) {
      Alert.alert('Invalid Time', 'End time must be later than start time.')
      return
    }

    const payload = {
      title: title.trim(),
      category,
      startTime: start,
      endTime: end,
      days: [...selectedDays].sort((a, b) => a - b),
      description: description.trim(),
      completedDates: editingId
        ? routine.find(item => item.id === editingId)?.completedDates || []
        : []
    }

    const conflict = checkConflict(payload, editingId)

    if (conflict) {
      Alert.alert(
        'Time Conflict',
        `"${conflict.title}" already exists during this time on at least one selected day.`
      )
      return
    }

    try {
      setIsSaving(true)

      if (editingId) {
        const response = await API.put(`/daily-routines/${editingId}`, payload)

        const updated = mapRoutine(response.data.routine)

        setRoutine(previous =>
          previous.map(item => (item.id === editingId ? updated : item))
        )

        Alert.alert('Success', 'Routine updated successfully.')
      } else {
        const response = await API.post('/daily-routines', payload)

        setRoutine(previous => [...previous, mapRoutine(response.data.routine)])

        Alert.alert('Success', 'Activity added successfully.')
      }

      closeModal()
    } catch (error) {
      Alert.alert('Unable to Save', getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const toggleCompletion = async item => {
    const completedDates = item.completedDates || []
    const isCompleted = completedDates.includes(selectedDate)

    const nextDates = isCompleted
      ? completedDates.filter(date => date !== selectedDate)
      : [...completedDates, selectedDate]

    try {
      const response = await API.put(`/daily-routines/${item.id}`, {
        completedDates: nextDates
      })

      const updated = mapRoutine(response.data.routine)

      setRoutine(previous =>
        previous.map(value => (value.id === item.id ? updated : value))
      )
    } catch (error) {
      Alert.alert('Unable to Update Progress', getErrorMessage(error))
    }
  }

  const deleteActivity = id => {
    Alert.alert(
      'Delete Activity',
      'This routine will be removed from all selected days. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true)
              await API.delete(`/daily-routines/${id}`)

              setRoutine(previous => previous.filter(item => item.id !== id))

              Alert.alert('Deleted', 'Activity deleted successfully.')
            } catch (error) {
              Alert.alert('Delete Failed', getErrorMessage(error))
            } finally {
              setIsDeleting(false)
            }
          }
        }
      ]
    )
  }

  const applyTemplate = templateName => {
    const templateItems = templates[templateName].map(item => ({
      title: item[0],
      category: item[1],
      startTime: item[2],
      endTime: item[3],
      days: [0, 1, 2, 3, 4, 5, 6],
      description: `Created from ${templateName} template`,
      completedDates: []
    }))

    const combined = [...routine]

    for (const candidate of templateItems) {
      const conflict = combined.find(existing => {
        if (!existing.days.some(day => candidate.days.includes(day))) {
          return false
        }

        return (
          timeToMinutes(candidate.startTime) < timeToMinutes(existing.end) &&
          timeToMinutes(candidate.endTime) > timeToMinutes(existing.start)
        )
      })

      if (conflict) {
        Alert.alert(
          'Template Conflict',
          `"${candidate.title}" overlaps with "${conflict.title}". Please remove or edit conflicting routines first.`
        )
        return
      }

      combined.push({
        id: `temporary-${candidate.title}`,
        title: candidate.title,
        start: candidate.startTime,
        end: candidate.endTime,
        days: candidate.days
      })
    }

    Alert.alert(
      'Apply Template',
      `Add the ${templateName} template to your weekly routine? Existing routines will be kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Apply',
          onPress: async () => {
            try {
              setIsApplyingTemplate(true)

              const newItems = []

              for (const item of templateItems) {
                const response = await API.post('/daily-routines', item)
                newItems.push(mapRoutine(response.data.routine))
              }

              setRoutine(previous => [...previous, ...newItems])
              setTemplateModalVisible(false)

              Alert.alert(
                'Success',
                `${templateName} template added successfully.`
              )
            } catch (error) {
              await loadRoutine(false)
              Alert.alert('Template Failed', getErrorMessage(error))
            } finally {
              setIsApplyingTemplate(false)
            }
          }
        }
      ]
    )
  }

  const formatSelectedDate = () => {
    return new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color={coral} />
          <Text style={[styles.loadingText, { color: muted }]}>
            Loading routine...
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={styles.container}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.heading, { color: text }]}>Daily Routine</Text>
            <Text style={[styles.subtitle, { color: muted }]}>
              Build better habits and stay consistent.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <CalendarDays size={23} color={coral} />
          </View>
        </View>

        {/* DAILY OVERVIEW */}
        <View style={[styles.summaryCard, { backgroundColor: coral }]}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryLabel}>Daily Overview</Text>
              <Text style={styles.summaryNumber}>
                {activityCount}{' '}
                {activityCount === 1 ? 'Activity' : 'Activities'}
              </Text>
            </View>
            <Sun size={35} color='#FFFFFF' />
          </View>

          <Text style={styles.summaryDescription}>{formatSelectedDate()}</Text>

          <View style={styles.summaryStats}>
            <View>
              <Text style={styles.summaryStatNumber}>
                {completedCount}/{activityCount}
              </Text>
              <Text style={styles.summaryStatLabel}>Completed</Text>
            </View>

            <View>
              <Text style={styles.summaryStatNumber}>{progress}%</Text>
              <Text style={styles.summaryStatLabel}>Progress</Text>
            </View>

            <View>
              <Text style={styles.summaryStatNumber}>
                {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
              </Text>
              <Text style={styles.summaryStatLabel}>Planned time</Text>
            </View>
          </View>
        </View>

        {/* PROGRESS */}
        <View
          style={[
            styles.progressCard,
            { backgroundColor: card, borderColor: border }
          ]}
        >
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: text }]}>
                Daily Progress
              </Text>
              <Text style={[styles.sectionHint, { color: muted }]}>
                Keep building your consistency
              </Text>
            </View>
            <Flame size={23} color={coral} />
          </View>

          <View style={[styles.progressTrack, { backgroundColor: border }]}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>

          <View style={styles.progressFooter}>
            <Text style={{ color: muted, fontSize: 11 }}>
              {completedCount} completed
            </Text>
            <Text style={{ color: muted, fontSize: 11 }}>
              {activityCount - completedCount} remaining
            </Text>
          </View>
        </View>

        {/* UPCOMING */}
        {upcomingRoutine && (
          <View
            style={[
              styles.upcomingCard,
              { backgroundColor: card, borderColor: border }
            ]}
          >
            <View style={styles.upcomingIcon}>
              <AlarmClock size={23} color={coral} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.upcomingLabel}>NEXT UP</Text>
              <Text style={[styles.upcomingTitle, { color: text }]}>
                {upcomingRoutine.title}
              </Text>
              <Text style={[styles.upcomingSubtext, { color: muted }]}>
                Starts at {displayTime(upcomingRoutine.start)}
                {' · '}
                {getDuration(upcomingRoutine.start, upcomingRoutine.end)}
              </Text>
            </View>
          </View>
        )}

        {/* WEEK PLANNER */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: text }]}>
              Routine Planner
            </Text>
            <Text style={[styles.sectionHint, { color: muted }]}>
              Select a date to view your routine
            </Text>
          </View>

          <View style={styles.dateControls}>
            <TouchableOpacity
              onPress={() => changeDate(-1)}
              style={[
                styles.dateArrow,
                { backgroundColor: card, borderColor: border }
              ]}
            >
              <ChevronLeft size={18} color={text} />
            </TouchableOpacity>

            <TouchableOpacity onPress={goToToday} style={styles.todayButton}>
              <Text style={styles.todayButtonText}>Today</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => changeDate(1)}
              style={[
                styles.dateArrow,
                { backgroundColor: card, borderColor: border }
              ]}
            >
              <ChevronRight size={18} color={text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.weekContainer}>
          {weekDays.map(item => (
            <TouchableOpacity
              key={item.key}
              onPress={() => setSelectedDate(item.key)}
              style={[
                styles.weekDay,
                {
                  backgroundColor: selectedDate === item.key ? coral : card,
                  borderColor: selectedDate === item.key ? coral : border
                }
              ]}
            >
              <Text
                style={[
                  styles.weekDayLabel,
                  {
                    color: selectedDate === item.key ? '#FFFFFF' : muted
                  }
                ]}
              >
                {item.label}
              </Text>

              <Text
                style={[
                  styles.weekDayNumber,
                  {
                    color: selectedDate === item.key ? '#FFFFFF' : text
                  }
                ]}
              >
                {item.date}
              </Text>

              <Text
                style={[
                  styles.weekDayCount,
                  {
                    color: selectedDate === item.key ? '#FFFFFFCC' : muted
                  }
                ]}
              >
                {getDayStats(item.day)}
              </Text>

              {item.key === todayKey() && (
                <View
                  style={[
                    styles.todayDot,
                    {
                      backgroundColor:
                        selectedDate === item.key ? '#FFFFFF' : coral
                    }
                  ]}
                />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* TEMPLATES */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: text }]}>
              Routine Templates
            </Text>
            <Text style={[styles.sectionHint, { color: muted }]}>
              Start with a ready-made routine
            </Text>
          </View>
          <Sparkles size={20} color={coral} />
        </View>

        <View style={styles.templateContainer}>
          {Object.keys(templates).map(name => (
            <TouchableOpacity
              key={name}
              disabled={isApplyingTemplate}
              style={[
                styles.templateButton,
                { backgroundColor: card, borderColor: border }
              ]}
              onPress={() => applyTemplate(name)}
            >
              <Text style={[styles.templateText, { color: text }]}>{name}</Text>
              <Text style={[styles.templateSubtext, { color: muted }]}>
                {templates[name].length} activities
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ACTIVITY LIST HEADER */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: text }]}>
              Daily Activities
            </Text>
            <Text style={[styles.sectionHint, { color: muted }]}>
              {formatSelectedDate()} · {todayRoutine.length} activities
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={openAddModal}
            disabled={isSaving || isApplyingTemplate}
          >
            <Plus size={18} color='#FFFFFF' />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* SEARCH */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: card, borderColor: border }
          ]}
        >
          <Search size={17} color={muted} />

          <TextInput
            style={[styles.searchInput, { color: text }]}
            placeholder='Search activities...'
            placeholderTextColor={muted}
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={17} color={muted} />
            </TouchableOpacity>
          )}
        </View>

        {/* CATEGORY FILTER */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {['All', ...categories].map(item => (
            <TouchableOpacity
              key={item}
              onPress={() => setFilterCategory(item)}
              style={[
                styles.filterButton,
                {
                  backgroundColor: filterCategory === item ? coral : card,
                  borderColor: filterCategory === item ? coral : border
                }
              ]}
            >
              <Text
                style={{
                  color: filterCategory === item ? '#FFFFFF' : muted,
                  fontSize: 11,
                  fontWeight: '800'
                }}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ROUTINE CARDS */}
        {todayRoutine.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: card, borderColor: border }
            ]}
          >
            <CalendarDays size={35} color={coral} />

            <Text style={[styles.emptyTitle, { color: text }]}>
              No Activities Planned
            </Text>

            <Text style={[styles.emptyDescription, { color: muted }]}>
              {search || filterCategory !== 'All'
                ? 'No activities match your search or category.'
                : 'Add a routine or choose a template to organize your day.'}
            </Text>

            {!search && filterCategory === 'All' && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={openAddModal}
              >
                <Text style={styles.emptyButtonText}>Create Routine</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          todayRoutine.map(item => {
            const Icon = getIcon(item.category)
            const categoryColor = getColor(item.category)
            const status = getRoutineStatus(item, selectedDate)
            const completed = status === 'completed'

            return (
              <View
                key={item.id}
                style={[
                  styles.activityCard,
                  {
                    backgroundColor: card,
                    borderColor: border,
                    opacity: completed ? 0.78 : 1
                  }
                ]}
              >
                <View style={styles.activityTop}>
                  <View
                    style={[
                      styles.activityIcon,
                      { backgroundColor: `${categoryColor}18` }
                    ]}
                  >
                    <Icon size={22} color={categoryColor} />
                  </View>

                  <View style={styles.activityInfo}>
                    <Text style={[styles.activityTitle, { color: text }]}>
                      {item.title}
                    </Text>

                    <View style={styles.timeRow}>
                      <Clock size={13} color={muted} />
                      <Text style={[styles.timeText, { color: muted }]}>
                        {displayTime(item.start)} - {displayTime(item.end)}
                      </Text>
                    </View>

                    <View style={styles.activityMeta}>
                      <Text
                        style={[
                          styles.categoryBadge,
                          {
                            color: categoryColor,
                            backgroundColor: `${categoryColor}18`
                          }
                        ]}
                      >
                        {item.category}
                      </Text>

                      <Text style={[styles.durationText, { color: muted }]}>
                        {getDuration(item.start, item.end)}
                      </Text>
                    </View>
                  </View>
                </View>

                {item.description ? (
                  <Text style={[styles.descriptionText, { color: muted }]}>
                    {item.description}
                  </Text>
                ) : null}

                <View style={styles.cardDaysRow}>
                  <View style={styles.repeatLabel}>
                    <RotateCcw size={12} color={muted} />
                    <Text
                      style={{
                        color: muted,
                        fontSize: 10,
                        fontWeight: '700'
                      }}
                    >
                      Repeats:
                    </Text>
                  </View>

                  <View style={styles.dayChips}>
                    {days
                      .filter(day => item.days.includes(day.value))
                      .map(day => (
                        <Text
                          key={day.value}
                          style={[
                            styles.dayChip,
                            {
                              color: teal,
                              backgroundColor: `${teal}18`
                            }
                          ]}
                        >
                          {day.label}
                        </Text>
                      ))}
                  </View>
                </View>

                <View style={styles.cardBottom}>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          status === 'completed'
                            ? `${teal}18`
                            : status === 'missed'
                            ? '#D95C5C18'
                            : status === 'ongoing'
                            ? `${coral}18`
                            : `${muted}15`
                      }
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '800',
                        color:
                          status === 'completed'
                            ? teal
                            : status === 'missed'
                            ? '#D95C5C'
                            : status === 'ongoing'
                            ? coral
                            : muted
                      }}
                    >
                      {status === 'completed'
                        ? 'Completed'
                        : status === 'missed'
                        ? 'Missed'
                        : status === 'ongoing'
                        ? 'In progress'
                        : 'Upcoming'}
                    </Text>
                  </View>

                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      onPress={() => toggleCompletion(item)}
                      style={[
                        styles.completeButton,
                        {
                          backgroundColor: completed ? teal : `${teal}15`
                        }
                      ]}
                    >
                      <Check size={15} color={completed ? '#FFFFFF' : teal} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => openEditModal(item)}
                      style={styles.actionButton}
                    >
                      <Edit3 size={16} color={teal} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => deleteActivity(item.id)}
                      style={styles.actionButton}
                      disabled={isDeleting}
                    >
                      <Trash2 size={16} color='#D95C5C' />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )
          })
        )}

        {/* SUMMARY */}
        <View style={[styles.tipCard, { backgroundColor: `${teal}12` }]}>
          <CheckCircle2 size={21} color={teal} />

          <View style={{ flex: 1 }}>
            <Text style={[styles.tipTitle, { color: text }]}>
              Consistency over Perfection
            </Text>
            <Text style={[styles.tipText, { color: muted }]}>
              Your routine repeats automatically on selected days. Completion is
              tracked separately for each date.
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.routineSummaryCard,
            { backgroundColor: card, borderColor: border }
          ]}
        >
          <View style={styles.summarySmallIcon}>
            <Activity size={20} color={coral} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.summarySmallTitle, { color: text }]}>
              {routine.length} active routine blocks
            </Text>
            <Text style={[styles.summarySmallText, { color: muted }]}>
              Total routines across your weekly planner.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* ADD / EDIT MODAL */}
      <Modal
        visible={modalVisible}
        transparent
        animationType='slide'
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: card }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: text }]}>
                  {editingId ? 'Edit Routine' : 'Add New Routine'}
                </Text>
                <Text style={[styles.sectionHint, { color: muted }]}>
                  Set your activity and repeat days
                </Text>
              </View>

              <TouchableOpacity onPress={closeModal}>
                <X size={23} color={muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps='handled'
            >
              <Text style={[styles.inputLabel, { color: text }]}>
                Activity Name
              </Text>

              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: bg,
                    color: text,
                    borderColor: border
                  }
                ]}
                placeholder='e.g. Mathematics Study'
                placeholderTextColor={muted}
                value={title}
                onChangeText={setTitle}
                maxLength={70}
              />

              <TimeSelector
                label='Start Time'
                value={start}
                onChange={setStart}
                colors={colors}
              />

              <TimeSelector
                label='End Time'
                value={end}
                onChange={setEnd}
                colors={colors}
              />

              <Text style={[styles.inputLabel, { color: text }]}>Category</Text>

              <View style={styles.categoryContainer}>
                {categories.map(item => {
                  const Icon = getIcon(item)
                  const selected = category === item
                  const itemColor = getColor(item)

                  return (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setCategory(item)}
                      style={[
                        styles.categoryButton,
                        {
                          backgroundColor: selected ? `${itemColor}18` : bg,
                          borderColor: selected ? itemColor : border
                        }
                      ]}
                    >
                      <Icon size={15} color={itemColor} />

                      <Text
                        style={{
                          color: selected ? itemColor : muted,
                          fontSize: 11,
                          fontWeight: '800'
                        }}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <Text style={[styles.inputLabel, { color: text }]}>
                Description (Optional)
              </Text>

              <TextInput
                style={[
                  styles.input,
                  styles.descriptionInput,
                  {
                    backgroundColor: bg,
                    color: text,
                    borderColor: border
                  }
                ]}
                placeholder='Add a short description'
                placeholderTextColor={muted}
                value={description}
                onChangeText={setDescription}
                maxLength={180}
                multiline
              />

              <Text style={[styles.inputLabel, { color: text }]}>
                Repeat on Days
              </Text>

              <View style={styles.modalDays}>
                {days.map(day => {
                  const selected = selectedDays.includes(day.value)

                  return (
                    <TouchableOpacity
                      key={day.value}
                      onPress={() => toggleDay(day.value)}
                      style={[
                        styles.modalDayButton,
                        {
                          backgroundColor: selected ? coral : bg,
                          borderColor: selected ? coral : border
                        }
                      ]}
                    >
                      <Text
                        style={{
                          color: selected ? '#FFFFFF' : muted,
                          fontWeight: '800',
                          fontSize: 11
                        }}
                      >
                        {day.label}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <Text style={[styles.selectedDaysText, { color: muted }]}>
                {selectedDays.length}{' '}
                {selectedDays.length === 1 ? 'day' : 'days'} selected
              </Text>

              <TouchableOpacity
                style={[styles.saveButton, isSaving && { opacity: 0.7 }]}
                onPress={saveActivity}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color='#FFFFFF' />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingId ? 'Save Changes' : 'Create Routine'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* TEMPLATE MODAL */}
      <Modal
        visible={templateModalVisible}
        transparent
        animationType='slide'
        onRequestClose={() => setTemplateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: card }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: text }]}>
                  Choose Template
                </Text>
                <Text style={[styles.sectionHint, { color: muted }]}>
                  Add a ready-made weekly routine
                </Text>
              </View>

              <TouchableOpacity onPress={() => setTemplateModalVisible(false)}>
                <X size={23} color={muted} />
              </TouchableOpacity>
            </View>

            {Object.keys(templates).map(name => (
              <TouchableOpacity
                key={name}
                style={[
                  styles.templateModalItem,
                  { backgroundColor: bg, borderColor: border }
                ]}
                disabled={isApplyingTemplate}
                onPress={() => applyTemplate(name)}
              >
                <View style={styles.templateModalIcon}>
                  {name === 'Student' ? (
                    <BookOpen size={22} color={teal} />
                  ) : name === 'Healthy' ? (
                    <Heart size={22} color={coral} />
                  ) : (
                    <Sparkles size={22} color='#8C78C7' />
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.templateText, { color: text }]}>
                    {name === 'Student'
                      ? 'Student Routine'
                      : name === 'Healthy'
                      ? 'Healthy Lifestyle'
                      : 'Deep Focus Routine'}
                  </Text>
                  <Text style={[styles.templateSubtext, { color: muted }]}>
                    {templates[name].length} activities · All 7 days
                  </Text>
                </View>

                <ChevronRight size={19} color={muted} />
              </TouchableOpacity>
            ))}

            {isApplyingTemplate && (
              <View style={styles.templateLoading}>
                <ActivityIndicator color={coral} />
                <Text style={{ color: muted, fontSize: 12 }}>
                  Applying template...
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

// ========================================
// STYLES
// ========================================

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },

  loadingText: { fontSize: 14, fontWeight: '700' },

  container: { padding: 20, paddingBottom: 45 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22
  },

  heading: { fontSize: 27, fontWeight: '900' },
  subtitle: { fontSize: 13, marginTop: 5 },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#E9786018',
    alignItems: 'center',
    justifyContent: 'center'
  },

  summaryCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 17
  },

  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },

  summaryLabel: { color: '#FFFFFFCC', fontSize: 13 },

  summaryNumber: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    marginTop: 6
  },

  summaryDescription: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 12
  },

  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF40'
  },

  summaryStatNumber: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900'
  },

  summaryStatLabel: {
    color: '#FFFFFFCC',
    fontSize: 10,
    marginTop: 4
  },

  progressCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20
  },

  progressTrack: {
    height: 9,
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 16
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: teal
  },

  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9
  },

  upcomingCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 22
  },

  upcomingIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#E9786018',
    alignItems: 'center',
    justifyContent: 'center'
  },

  upcomingLabel: {
    color: coral,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1
  },

  upcomingTitle: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 4
  },

  upcomingSubtext: { fontSize: 11, marginTop: 4 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
    marginTop: 9
  },

  sectionTitle: { fontSize: 17, fontWeight: '900' },
  sectionHint: { fontSize: 11, marginTop: 4 },

  dateControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },

  dateArrow: {
    width: 31,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },

  todayButton: {
    backgroundColor: coral,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 9
  },

  todayButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900'
  },

  weekContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
    marginBottom: 23
  },

  weekDay: {
    flex: 1,
    minHeight: 78,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8
  },

  weekDayLabel: { fontSize: 10, fontWeight: '800' },
  weekDayNumber: { fontSize: 17, fontWeight: '900', marginTop: 5 },
  weekDayCount: { fontSize: 8, marginTop: 3 },
  todayDot: { width: 5, height: 5, borderRadius: 5, marginTop: 4 },

  templateContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 23
  },

  templateButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center'
  },

  templateText: { fontWeight: '800', fontSize: 12 },
  templateSubtext: { fontSize: 9, marginTop: 5 },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: coral,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10
  },

  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12
  },

  searchBox: {
    minHeight: 45,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 11
  },

  searchInput: { flex: 1, fontSize: 12, paddingVertical: 10 },

  filterScroll: { marginBottom: 14 },
  filterContainer: { gap: 7, paddingRight: 5 },

  filterButton: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8
  },

  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 25,
    alignItems: 'center'
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    marginTop: 13
  },

  emptyDescription: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 19
  },

  emptyButton: {
    backgroundColor: coral,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 17
  },

  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '800'
  },

  activityCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    marginBottom: 11
  },

  activityTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11
  },

  activityIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },

  activityInfo: { flex: 1 },
  activityTitle: { fontSize: 14, fontWeight: '900' },

  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7
  },

  timeText: { fontSize: 11 },

  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 8
  },

  categoryBadge: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    overflow: 'hidden'
  },

  durationText: { fontSize: 10, fontWeight: '700' },

  descriptionText: {
    fontSize: 11,
    lineHeight: 17,
    marginTop: 11
  },

  cardDaysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12
  },

  repeatLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },

  dayChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5
  },

  dayChip: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden'
  },

  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#88888820',
    marginTop: 13,
    paddingTop: 11
  },

  statusBadge: {
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 6
  },

  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },

  completeButton: {
    width: 29,
    height: 29,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center'
  },

  actionButton: { padding: 4 },

  tipCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 15,
    borderRadius: 14,
    marginTop: 12
  },

  tipTitle: { fontSize: 13, fontWeight: '900' },
  tipText: { fontSize: 11, lineHeight: 17, marginTop: 4 },

  routineSummaryCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12
  },

  summarySmallIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#E9786018',
    alignItems: 'center',
    justifyContent: 'center'
  },

  summarySmallTitle: { fontSize: 12, fontWeight: '900' },
  summarySmallText: { fontSize: 10, marginTop: 4 },

  // MODALS
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000080',
    justifyContent: 'flex-end'
  },

  modalCard: {
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 22,
    maxHeight: '92%'
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },

  modalTitle: { fontSize: 20, fontWeight: '900' },

  inputLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
    marginTop: 16
  },

  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 13
  },

  descriptionInput: {
    minHeight: 75,
    paddingTop: 12,
    textAlignVertical: 'top'
  },

  // TIME SELECTOR STYLES
  timeSelectorContainer: {
    marginBottom: 4
  },

  timeSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },

  timeInputGroup: {
    flex: 1,
    height: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 5
  },

  timeNumberInput: {
    flex: 1,
    height: 47,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    paddingHorizontal: 2
  },

  timeColon: {
    fontSize: 20,
    fontWeight: '900'
  },

  timePeriodContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 11,
    padding: 3,
    gap: 3
  },

  timePeriodButton: {
    minWidth: 39,
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },

  timePeriodButtonActive: {
    backgroundColor: coral
  },

  timePeriodText: {
    fontSize: 12,
    fontWeight: '900'
  },

  // CATEGORY
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },

  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 9
  },

  modalDays: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4
  },

  modalDayButton: {
    width: 39,
    height: 39,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },

  selectedDaysText: {
    fontSize: 10,
    marginTop: 8
  },

  saveButton: {
    height: 51,
    borderRadius: 12,
    backgroundColor: coral,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: 15
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900'
  },

  templateModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 13,
    padding: 13,
    gap: 12,
    marginBottom: 10
  },

  templateModalIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#E9786018',
    alignItems: 'center',
    justifyContent: 'center'
  },

  templateLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 12
  }
})
