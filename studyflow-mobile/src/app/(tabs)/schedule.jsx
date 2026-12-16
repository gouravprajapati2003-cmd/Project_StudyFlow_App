import { useEffect, useMemo, useState } from 'react'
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
import AsyncStorage from '@react-native-async-storage/async-storage'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Plus,
  CalendarDays,
  BookOpen,
  Dumbbell,
  Coffee,
  Moon,
  Briefcase,
  Trash2,
  X,
  Pencil,
  CheckCircle2,
  Clock3,
  Target,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  ListChecks
} from 'lucide-react-native'

import { useAppTheme } from '../../context/ThemeContext'
import API from '../../services/api'

const coral = '#E97860'
const teal = '#168F83'
const GOAL_KEY = 'studyflow_schedule_daily_goal'

const categories = [
  { name: 'Study', icon: BookOpen },
  { name: 'Exercise', icon: Dumbbell },
  { name: 'Break', icon: Coffee },
  { name: 'Sleep', icon: Moon },
  { name: 'Personal', icon: Briefcase },
  { name: 'Other', icon: CalendarDays }
]

const repeatOptions = ['Never', 'Daily', 'Weekly']
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const views = ['Daily', 'Weekly', 'Monthly']

const getDateKey = date => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getWeekday = dateKey => {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day).getDay()
}

const formatDate = date =>
  date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })

const formatMonth = date =>
  date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  })

const to24Hour = (hour, minute, period) => {
  let hours = Number(hour)

  if (period === 'AM') {
    if (hours === 12) hours = 0
  } else if (hours !== 12) {
    hours += 12
  }

  return `${String(hours).padStart(2, '0')}:${minute}`
}

const to12Hour = time => {
  const [hours, minutes] = time.split(':').map(Number)

  return {
    hour: String(hours % 12 || 12).padStart(2, '0'),
    minute: String(minutes).padStart(2, '0'),
    period: hours >= 12 ? 'PM' : 'AM'
  }
}

const displayTime = time => {
  const parsed = to12Hour(time)
  return `${parsed.hour}:${parsed.minute} ${parsed.period}`
}

const getMinutes = time => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const getSessionMinutes = item =>
  Math.max(0, getMinutes(item.endTime) - getMinutes(item.startTime))

const formatDuration = minutes => {
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60

  if (!hours) return `${remaining}m`
  if (!remaining) return `${hours}h`
  return `${hours}h ${remaining}m`
}

const mapSchedule = item => ({
  id: item._id,
  title: item.title,
  category: item.category,
  startTime: item.startTime,
  endTime: item.endTime,
  date: item.date,
  notes: item.description || '',
  subject: item.subject || '',
  repeat: item.repeat || 'Never',
  completed: Boolean(item.completed),
  completedDates: item.completedDates || []
})

const occursOnDate = (item, selectedKey) => {
  if (selectedKey < item.date) return false

  if (item.repeat === 'Daily') return true

  if (item.repeat === 'Weekly') {
    return getWeekday(item.date) === getWeekday(selectedKey)
  }

  return item.date === selectedKey
}

function TimeSelector ({
  label,
  hour,
  minute,
  period,
  onHourChange,
  onMinuteChange,
  onPeriodChange,
  colors,
  styles
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.inputLabel}>{label}</Text>

      <View style={styles.timeSelector}>
        <TextInput
          value={hour}
          onChangeText={value =>
            onHourChange(value.replace(/[^0-9]/g, '').slice(0, 2))
          }
          keyboardType='number-pad'
          maxLength={2}
          placeholder='07'
          placeholderTextColor={colors.muted}
          style={styles.timePartInput}
        />

        <Text style={styles.timeColon}>:</Text>

        <TextInput
          value={minute}
          onChangeText={value =>
            onMinuteChange(value.replace(/[^0-9]/g, '').slice(0, 2))
          }
          keyboardType='number-pad'
          maxLength={2}
          placeholder='00'
          placeholderTextColor={colors.muted}
          style={styles.timePartInput}
        />
      </View>

      <View style={styles.periodSelector}>
        {['AM', 'PM'].map(option => (
          <TouchableOpacity
            key={option}
            onPress={() => onPeriodChange(option)}
            style={[
              styles.periodButton,
              period === option && styles.activePeriod
            ]}
          >
            <Text
              style={[
                styles.periodText,
                period === option && styles.activePeriodText
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}

export default function ScheduleScreen () {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)

  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [selectedDate, setSelectedDate] = useState(new Date())
  const [activeView, setActiveView] = useState('Daily')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [search, setSearch] = useState('')

  const [dailyGoal, setDailyGoal] = useState(8)
  const [goalModalVisible, setGoalModalVisible] = useState(false)
  const [goalInput, setGoalInput] = useState('8')

  const [modalVisible, setModalVisible] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Study')
  const [notes, setNotes] = useState('')
  const [repeat, setRepeat] = useState('Never')

  const [startHour, setStartHour] = useState('07')
  const [startMinute, setStartMinute] = useState('00')
  const [startPeriod, setStartPeriod] = useState('AM')

  const [endHour, setEndHour] = useState('08')
  const [endMinute, setEndMinute] = useState('00')
  const [endPeriod, setEndPeriod] = useState('AM')

  const selectedKey = getDateKey(selectedDate)
  const todayKey = getDateKey(new Date())

  const loadSchedules = async () => {
    try {
      const response = await API.get('/schedule')
      const data = response.data.schedules || []
      setSessions(data.map(mapSchedule))
    } catch (error) {
      Alert.alert(
        'Schedule Error',
        error.response?.data?.message || 'Unable to load your schedule.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSchedules()
    loadGoal()
  }, [])

  const loadGoal = async () => {
    try {
      const storedGoal = await AsyncStorage.getItem(GOAL_KEY)

      if (storedGoal) {
        const parsed = Number(storedGoal)

        if (Number.isFinite(parsed) && parsed > 0) {
          setDailyGoal(parsed)
          setGoalInput(String(parsed))
        }
      }
    } catch {
      // Keep the default goal if local storage is unavailable.
    }
  }

  const weekDates = useMemo(() => {
    const start = new Date(selectedDate)
    start.setDate(start.getDate() - start.getDay())

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start)
      date.setDate(start.getDate() + index)
      return date
    })
  }, [selectedKey])

  const monthDates = useMemo(() => {
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const totalDays = new Date(year, month + 1, 0).getDate()

    return [
      ...Array(firstDay).fill(null),
      ...Array.from(
        { length: totalDays },
        (_, index) => new Date(year, month, index + 1)
      )
    ]
  }, [selectedDate.getFullYear(), selectedDate.getMonth()])

  const daySessions = useMemo(() => {
    return sessions
      .filter(item => occursOnDate(item, selectedKey))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [sessions, selectedKey])

  const studyMinutes = daySessions
    .filter(item => item.category === 'Study')
    .reduce((total, item) => total + getSessionMinutes(item), 0)

  const totalMinutes = daySessions.reduce(
    (total, item) => total + getSessionMinutes(item),
    0
  )

  const completedCount = daySessions.filter(
    item =>
      item.completedDates.includes(selectedKey) ||
      (item.repeat === 'Never' && item.completed)
  ).length

  const plannedCount = daySessions.length
  const goalMinutes = dailyGoal * 60

  const goalProgress = Math.min(
    100,
    goalMinutes > 0 ? (studyMinutes / goalMinutes) * 100 : 0
  )

  const visibleSessions = daySessions.filter(item => {
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory

    const matchesSearch =
      !search.trim() ||
      item.title.toLowerCase().includes(search.trim().toLowerCase()) ||
      item.category.toLowerCase().includes(search.trim().toLowerCase()) ||
      item.subject.toLowerCase().includes(search.trim().toLowerCase())

    return matchesCategory && matchesSearch
  })

  const getIcon = name =>
    categories.find(item => item.name === name)?.icon || BookOpen

  const isCompleted = item =>
    item.completedDates.includes(selectedKey) ||
    (item.repeat === 'Never' && item.completed)

  const changeDate = amount => {
    const next = new Date(selectedDate)

    if (activeView === 'Monthly') {
      next.setMonth(next.getMonth() + amount)
    } else if (activeView === 'Weekly') {
      next.setDate(next.getDate() + amount * 7)
    } else {
      next.setDate(next.getDate() + amount)
    }

    setSelectedDate(next)
  }

  const openAddModal = () => {
    setEditingId(null)
    setTitle('')
    setCategory('Study')
    setNotes('')
    setRepeat('Never')

    setStartHour('07')
    setStartMinute('00')
    setStartPeriod('AM')

    setEndHour('08')
    setEndMinute('00')
    setEndPeriod('AM')

    setModalVisible(true)
  }

  const openEditModal = item => {
    const start = to12Hour(item.startTime)
    const end = to12Hour(item.endTime)

    setEditingId(item.id)
    setTitle(item.title)
    setCategory(item.category)
    setNotes(item.notes || '')
    setRepeat(item.repeat || 'Never')

    setStartHour(start.hour)
    setStartMinute(start.minute)
    setStartPeriod(start.period)

    setEndHour(end.hour)
    setEndMinute(end.minute)
    setEndPeriod(end.period)

    setModalVisible(true)
  }

  const saveSession = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a session title.')
      return
    }

    const validHour = value =>
      /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 12

    const validMinute = value =>
      /^\d{1,2}$/.test(value) && Number(value) >= 0 && Number(value) <= 59

    if (
      !validHour(startHour) ||
      !validMinute(startMinute) ||
      !validHour(endHour) ||
      !validMinute(endMinute)
    ) {
      Alert.alert('Invalid Time', 'Please enter a valid hour and minute.')
      return
    }

    const startTime = to24Hour(
      startHour,
      startMinute.padStart(2, '0'),
      startPeriod
    )

    const endTime = to24Hour(endHour, endMinute.padStart(2, '0'), endPeriod)

    if (startTime >= endTime) {
      Alert.alert(
        'Invalid Time',
        'End time must be later than start time. Overnight sessions are not supported.'
      )
      return
    }

    const existingItem = editingId
      ? sessions.find(item => item.id === editingId)
      : null

    const payload = {
      title: title.trim(),
      category,
      date: existingItem?.date || selectedKey,
      startTime,
      endTime,
      description: notes.trim(),
      subject: existingItem?.subject || '',
      repeat
    }

    setSaving(true)

    try {
      if (editingId) {
        const response = await API.put(`/schedule/${editingId}`, payload)
        const updated = mapSchedule(response.data.schedule)

        setSessions(previous =>
          previous.map(item => (item.id === editingId ? updated : item))
        )
      } else {
        const response = await API.post('/schedule', payload)
        const created = mapSchedule(response.data.schedule)

        setSessions(previous => [...previous, created])
      }

      setModalVisible(false)
    } catch (error) {
      Alert.alert(
        'Unable to Save',
        error.response?.data?.message ||
          'Something went wrong. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const toggleCompletion = async item => {
    const completed = isCompleted(item)

    const completedDates = completed
      ? item.completedDates.filter(date => date !== selectedKey)
      : [...item.completedDates, selectedKey]

    const payload = {
      title: item.title,
      category: item.category,
      date: item.date,
      startTime: item.startTime,
      endTime: item.endTime,
      description: item.notes,
      subject: item.subject,
      repeat: item.repeat,
      completed: item.repeat === 'Never' ? !completed : item.completed,
      completedDates
    }

    try {
      const response = await API.put(`/schedule/${item.id}`, payload)
      const updated = mapSchedule(response.data.schedule)

      setSessions(previous =>
        previous.map(session => (session.id === item.id ? updated : session))
      )
    } catch (error) {
      Alert.alert(
        'Update Failed',
        error.response?.data?.message || 'Unable to update session status.'
      )
    }
  }

  const deleteSession = id => {
    Alert.alert(
      'Delete Session',
      'Are you sure you want to delete this session? This will remove the entire recurring schedule too.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await API.delete(`/schedule/${id}`)
              setSessions(previous => previous.filter(item => item.id !== id))
            } catch (error) {
              Alert.alert(
                'Delete Failed',
                error.response?.data?.message ||
                  'Unable to delete this session.'
              )
            }
          }
        }
      ]
    )
  }

  const saveGoal = async () => {
    const value = Number(goalInput)

    if (!Number.isFinite(value) || value < 1 || value > 24) {
      Alert.alert('Invalid Goal', 'Enter a daily goal between 1 and 24 hours.')
      return
    }

    try {
      await AsyncStorage.setItem(GOAL_KEY, String(value))
      setDailyGoal(value)
      setGoalModalVisible(false)
    } catch {
      Alert.alert('Error', 'Unable to save your daily goal.')
    }
  }

  const renderSession = item => {
    const Icon = getIcon(item.category)
    const completed = isCompleted(item)

    return (
      <View key={item.id} style={styles.sessionCard}>
        <View style={styles.sessionTime}>
          <Text style={styles.timeText}>{displayTime(item.startTime)}</Text>
          <View style={styles.timeLine} />
          <Text style={styles.endTimeText}>{displayTime(item.endTime)}</Text>
        </View>

        <View style={styles.sessionContent}>
          <View style={styles.sessionTop}>
            <View style={styles.sessionTitleArea}>
              <View style={styles.categoryIcon}>
                <Icon size={19} color={coral} />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.sessionTitle,
                    completed && styles.completedTitle
                  ]}
                >
                  {item.title}
                </Text>

                <Text style={styles.sessionCategory}>
                  {item.category} • {formatDuration(getSessionMinutes(item))}
                </Text>

                {item.repeat !== 'Never' && (
                  <Text style={styles.repeatBadge}>Repeats {item.repeat}</Text>
                )}
              </View>
            </View>
          </View>

          {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}

          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={() => toggleCompletion(item)}
              style={[
                styles.completionButton,
                completed && styles.completedButton
              ]}
              activeOpacity={0.8}
            >
              <CheckCircle2 size={15} color={completed ? '#FFFFFF' : teal} />

              <Text
                style={[
                  styles.completionButtonText,
                  completed && styles.completedButtonText
                ]}
              >
                {completed ? 'Completed' : 'Mark Done'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => openEditModal(item)}
              style={styles.actionButton}
              activeOpacity={0.8}
            >
              <Pencil size={15} color={teal} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => deleteSession(item.id)}
              style={styles.actionButton}
              activeOpacity={0.8}
            >
              <Trash2 size={15} color={coral} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    )
  }

  const renderCalendar = () => {
    if (activeView === 'Daily') {
      return (
        <View style={styles.weekCard}>
          {weekDates.map(date => {
            const key = getDateKey(date)
            const active = key === selectedKey
            const isToday = key === todayKey

            return (
              <TouchableOpacity
                key={key}
                style={[styles.dayItem, active && styles.activeDay]}
                onPress={() => setSelectedDate(date)}
              >
                <Text style={[styles.dayName, active && styles.activeDayText]}>
                  {days[date.getDay()]}
                </Text>

                <Text
                  style={[styles.dayNumber, active && styles.activeDayText]}
                >
                  {date.getDate()}
                </Text>

                {isToday && (
                  <View
                    style={[styles.todayDot, active && styles.todayDotActive]}
                  />
                )}
              </TouchableOpacity>
            )
          })}
        </View>
      )
    }

    if (activeView === 'Weekly') {
      return (
        <View style={styles.weekCalendar}>
          {weekDates.map(date => {
            const key = getDateKey(date)
            const active = key === selectedKey
            const count = sessions.filter(item =>
              occursOnDate(item, key)
            ).length

            return (
              <TouchableOpacity
                key={key}
                onPress={() => setSelectedDate(date)}
                style={[styles.weekCalendarDay, active && styles.activeWeekDay]}
              >
                <Text
                  style={[
                    styles.weekCalendarName,
                    active && styles.activeDayText
                  ]}
                >
                  {days[date.getDay()]}
                </Text>

                <Text
                  style={[
                    styles.weekCalendarNumber,
                    active && styles.activeDayText
                  ]}
                >
                  {date.getDate()}
                </Text>

                <Text
                  style={[
                    styles.weekCalendarCount,
                    active && styles.activeDayText
                  ]}
                >
                  {count} plan{count === 1 ? '' : 's'}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      )
    }

    return (
      <View style={styles.monthCard}>
        <View style={styles.monthWeekHeader}>
          {days.map(day => (
            <Text key={day} style={styles.monthWeekText}>
              {day}
            </Text>
          ))}
        </View>

        <View style={styles.monthGrid}>
          {monthDates.map((date, index) => {
            if (!date) {
              return (
                <View key={`empty-${index}`} style={styles.monthDayEmpty} />
              )
            }

            const key = getDateKey(date)
            const active = key === selectedKey
            const isToday = key === todayKey

            const count = sessions.filter(item =>
              occursOnDate(item, key)
            ).length

            return (
              <TouchableOpacity
                key={key}
                onPress={() => setSelectedDate(date)}
                style={[styles.monthDay, active && styles.activeMonthDay]}
              >
                <Text
                  style={[
                    styles.monthDayText,
                    active && styles.activeDayText,
                    isToday && !active && styles.todayMonthText
                  ]}
                >
                  {date.getDate()}
                </Text>

                {count > 0 && (
                  <View
                    style={[styles.monthDot, active && styles.monthDotActive]}
                  />
                )}
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color={coral} />
          <Text style={styles.loadingText}>Loading schedule...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>PLAN YOUR DAY</Text>
            <Text style={styles.heading}>My Schedule</Text>
            <Text style={styles.subtitle}>
              Organize your time, achieve your goals.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={openAddModal}
            activeOpacity={0.8}
          >
            <Plus color='#FFFFFF' size={18} />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#E9786018' }]}>
              <CalendarDays color={coral} size={19} />
            </View>
            <Text style={styles.statValue}>{plannedCount}</Text>
            <Text style={styles.statLabel}>Total Plans</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#168F8318' }]}>
              <BookOpen color={teal} size={19} />
            </View>
            <Text style={styles.statValue}>{formatDuration(studyMinutes)}</Text>
            <Text style={styles.statLabel}>Study Time</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#168F8318' }]}>
              <CheckCircle2 color={teal} size={19} />
            </View>
            <Text style={styles.statValue}>{completedCount}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#E9786018' }]}>
              <Clock3 color={coral} size={19} />
            </View>
            <Text style={styles.statValue}>{formatDuration(totalMinutes)}</Text>
            <Text style={styles.statLabel}>Planned Time</Text>
          </View>
        </View>

        <View style={styles.goalCard}>
          <View style={styles.goalTop}>
            <View style={styles.goalHeading}>
              <View style={styles.goalIcon}>
                <Target size={20} color={coral} />
              </View>

              <View>
                <Text style={styles.goalTitle}>Daily Study Goal</Text>
                <Text style={styles.goalSubtitle}>
                  {formatDuration(studyMinutes)} of {dailyGoal}h completed
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => {
                setGoalInput(String(dailyGoal))
                setGoalModalVisible(true)
              }}
              style={styles.editGoalButton}
            >
              <Pencil size={14} color={teal} />
              <Text style={styles.editGoalText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${goalProgress}%` }]}
            />
          </View>

          <View style={styles.goalBottom}>
            <Text style={styles.goalBottomText}>
              {Math.round(goalProgress)}% completed
            </Text>

            <Text style={styles.goalBottomText}>
              {formatDuration(Math.max(0, goalMinutes - studyMinutes))}{' '}
              remaining
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Calendar</Text>
            <Text style={styles.sectionHint}>Choose your planning view</Text>
          </View>
        </View>

        <View style={styles.viewSelector}>
          {views.map(view => (
            <TouchableOpacity
              key={view}
              onPress={() => setActiveView(view)}
              style={[
                styles.viewOption,
                activeView === view && styles.activeViewOption
              ]}
            >
              <Text
                style={[
                  styles.viewOptionText,
                  activeView === view && styles.activeViewOptionText
                ]}
              >
                {view}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.calendarHeading}>
          <TouchableOpacity
            style={styles.calendarArrow}
            onPress={() => changeDate(-1)}
          >
            <ChevronLeft size={19} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.calendarTitle}>
            {activeView === 'Monthly'
              ? formatMonth(selectedDate)
              : activeView === 'Weekly'
              ? `${formatDate(weekDates[0])} – ${formatDate(weekDates[6])}`
              : formatDate(selectedDate)}
          </Text>

          <TouchableOpacity
            style={styles.calendarArrow}
            onPress={() => changeDate(1)}
          >
            <ChevronRight size={19} color={colors.text} />
          </TouchableOpacity>
        </View>

        {renderCalendar()}

        <TouchableOpacity
          onPress={() => setSelectedDate(new Date())}
          style={styles.todayButton}
        >
          <Text style={styles.todayButtonText}>Go to Today</Text>
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Daily Plan</Text>
            <Text style={styles.sectionHint}>
              {formatDate(selectedDate)} • {daySessions.length} sessions
            </Text>
          </View>

          <TouchableOpacity onPress={openAddModal}>
            <Text style={styles.addText}>+ Add New</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <Search size={18} color={colors.muted} />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder='Search sessions...'
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={17} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterHeader}>
          <Filter size={15} color={colors.muted} />
          <Text style={styles.filterTitle}>Filter by category</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
        >
          {['All', ...categories.map(item => item.name)].map(name => {
            const active = selectedCategory === name

            return (
              <TouchableOpacity
                key={name}
                onPress={() => setSelectedCategory(name)}
                style={[styles.filterChip, active && styles.activeFilterChip]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.activeFilterChipText
                  ]}
                >
                  {name}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {visibleSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <ListChecks size={32} color={colors.muted} />
            </View>

            <Text style={styles.emptyTitle}>
              {daySessions.length === 0
                ? 'No sessions planned'
                : 'No matching sessions'}
            </Text>

            <Text style={styles.emptyText}>
              {daySessions.length === 0
                ? 'Add a study session to organize your day.'
                : 'Try another search or category filter.'}
            </Text>

            {daySessions.length === 0 && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={openAddModal}
              >
                <Text style={styles.emptyButtonText}>Create Session</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          visibleSessions.map(renderSession)
        )}

        <View style={styles.insightCard}>
          <View style={styles.insightIcon}>
            <TrendingUp size={20} color={teal} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.insightTitle}>Your Daily Insight</Text>
            <Text style={styles.insightText}>
              {studyMinutes >= goalMinutes
                ? 'Great work! You have achieved your daily study goal.'
                : studyMinutes > 0
                ? `Keep going! ${formatDuration(
                    goalMinutes - studyMinutes
                  )} more to reach your study goal.`
                : 'Start with one focused study session and build your daily progress.'}
            </Text>
          </View>
        </View>

        <View style={styles.tipCard}>
          <Text style={styles.tipEmoji}>💡</Text>

          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>Planning Tip</Text>
            <Text style={styles.tipText}>
              Take short breaks between study sessions to stay focused and
              productive.
            </Text>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType='slide'
        onRequestClose={() => !saving && setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingId ? 'Edit Session' : 'New Session'}
                </Text>

                <Text style={styles.modalSubtitle}>
                  {formatDate(selectedDate)}
                </Text>
              </View>

              <TouchableOpacity
                disabled={saving}
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <X size={21} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps='handled'
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.inputLabel}>Session Title</Text>

              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder='e.g. Mathematics'
                placeholderTextColor={colors.muted}
                style={styles.input}
                maxLength={80}
              />

              <Text style={styles.inputLabel}>Category</Text>

              <View style={styles.categoryList}>
                {categories.map(item => {
                  const active = category === item.name
                  const Icon = item.icon

                  return (
                    <TouchableOpacity
                      key={item.name}
                      onPress={() => setCategory(item.name)}
                      style={[
                        styles.categoryOption,
                        active && styles.activeCategory
                      ]}
                    >
                      <Icon
                        size={17}
                        color={active ? '#FFFFFF' : colors.muted}
                      />

                      <Text
                        style={[
                          styles.categoryText,
                          active && styles.activeCategoryText
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <Text style={styles.inputLabel}>Repeat</Text>

              <View style={styles.repeatOptions}>
                {repeatOptions.map(option => {
                  const active = repeat === option

                  return (
                    <TouchableOpacity
                      key={option}
                      onPress={() => setRepeat(option)}
                      style={[
                        styles.repeatOption,
                        active && styles.activeRepeatOption
                      ]}
                    >
                      <Text
                        style={[
                          styles.repeatOptionText,
                          active && styles.activeRepeatOptionText
                        ]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <View style={styles.timeInputs}>
                <TimeSelector
                  label='Start Time'
                  hour={startHour}
                  minute={startMinute}
                  period={startPeriod}
                  onHourChange={setStartHour}
                  onMinuteChange={setStartMinute}
                  onPeriodChange={setStartPeriod}
                  colors={colors}
                  styles={styles}
                />

                <TimeSelector
                  label='End Time'
                  hour={endHour}
                  minute={endMinute}
                  period={endPeriod}
                  onHourChange={setEndHour}
                  onMinuteChange={setEndMinute}
                  onPeriodChange={setEndPeriod}
                  colors={colors}
                  styles={styles}
                />
              </View>

              <Text style={styles.inputLabel}>Notes (Optional)</Text>

              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder='Add some details...'
                placeholderTextColor={colors.muted}
                style={[styles.input, styles.notesInput]}
                multiline
                textAlignVertical='top'
                maxLength={300}
              />

              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                onPress={saveSession}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color='#FFFFFF' />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingId ? 'Save Changes' : 'Create Session'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={goalModalVisible}
        transparent
        animationType='fade'
        onRequestClose={() => setGoalModalVisible(false)}
      >
        <View style={styles.goalModalOverlay}>
          <View style={styles.goalModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Daily Study Goal</Text>

              <TouchableOpacity
                onPress={() => setGoalModalVisible(false)}
                style={styles.closeButton}
              >
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Goal in hours (1–24)</Text>

            <TextInput
              value={goalInput}
              onChangeText={value =>
                setGoalInput(value.replace(/[^0-9]/g, '').slice(0, 2))
              }
              keyboardType='number-pad'
              placeholder='8'
              placeholderTextColor={colors.muted}
              style={styles.input}
              maxLength={2}
            />

            <TouchableOpacity style={styles.saveButton} onPress={saveGoal}>
              <Text style={styles.saveButtonText}>Save Goal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function createStyles (c) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: c.background },
    container: { flex: 1, backgroundColor: c.background },
    content: { padding: 18, paddingBottom: 35 },

    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12
    },
    loadingText: { color: c.muted, fontSize: 13, fontWeight: '700' },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20
    },
    eyebrow: {
      color: teal,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1.3
    },
    heading: {
      color: c.text,
      fontSize: 29,
      fontWeight: '900',
      marginTop: 5
    },
    subtitle: { color: c.muted, fontSize: 12, marginTop: 5 },

    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingHorizontal: 17,
      height: 43,
      borderRadius: 12,
      backgroundColor: coral
    },
    addButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '900'
    },

    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 15
    },
    statCard: {
      width: '48%',
      flexGrow: 1,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      padding: 13
    },
    statIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10
    },
    statValue: { color: c.text, fontSize: 19, fontWeight: '900' },
    statLabel: {
      color: c.muted,
      fontSize: 10,
      fontWeight: '700',
      marginTop: 4
    },

    goalCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 17,
      padding: 15,
      marginBottom: 25
    },
    goalTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    goalHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    goalIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    goalTitle: { color: c.text, fontSize: 13, fontWeight: '900' },
    goalSubtitle: { color: c.muted, fontSize: 10, marginTop: 4 },
    editGoalButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      padding: 8,
      borderRadius: 9,
      backgroundColor: c.soft
    },
    editGoalText: { color: teal, fontSize: 11, fontWeight: '900' },
    progressTrack: {
      height: 9,
      borderRadius: 10,
      backgroundColor: c.soft,
      overflow: 'hidden',
      marginTop: 17
    },
    progressFill: {
      height: '100%',
      backgroundColor: teal,
      borderRadius: 10
    },
    goalBottom: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 9
    },
    goalBottomText: { color: c.muted, fontSize: 10, fontWeight: '700' },

    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 13
    },
    sectionTitle: { color: c.text, fontSize: 18, fontWeight: '900' },
    sectionHint: { color: c.muted, fontSize: 11, marginTop: 4 },
    viewSelector: {
      flexDirection: 'row',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      padding: 4,
      marginBottom: 17
    },
    viewOption: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 9
    },
    activeViewOption: { backgroundColor: coral },
    viewOptionText: { color: c.muted, fontSize: 11, fontWeight: '800' },
    activeViewOptionText: { color: '#FFFFFF' },

    calendarHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12
    },
    calendarTitle: {
      color: c.text,
      fontSize: 13,
      fontWeight: '900',
      flex: 1,
      textAlign: 'center'
    },
    calendarArrow: {
      width: 33,
      height: 33,
      borderRadius: 10,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    weekCard: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 16,
      padding: 9
    },
    dayItem: {
      flex: 1,
      height: 65,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center'
    },
    activeDay: { backgroundColor: coral },
    dayName: { color: c.muted, fontSize: 10, fontWeight: '700' },
    dayNumber: {
      color: c.text,
      fontSize: 16,
      fontWeight: '900',
      marginTop: 7
    },
    activeDayText: { color: '#FFFFFF' },
    todayDot: {
      width: 4,
      height: 4,
      borderRadius: 5,
      backgroundColor: coral,
      marginTop: 4
    },
    todayDotActive: { backgroundColor: '#FFFFFF' },

    weekCalendar: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      padding: 8,
      gap: 6
    },
    weekCalendarDay: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 11,
      borderRadius: 10,
      backgroundColor: c.background
    },
    activeWeekDay: { backgroundColor: coral },
    weekCalendarName: {
      width: 45,
      color: c.muted,
      fontSize: 11,
      fontWeight: '800'
    },
    weekCalendarNumber: {
      flex: 1,
      color: c.text,
      fontSize: 13,
      fontWeight: '900'
    },
    weekCalendarCount: {
      color: c.muted,
      fontSize: 10,
      fontWeight: '700'
    },

    monthCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      padding: 10
    },
    monthWeekHeader: { flexDirection: 'row', marginBottom: 8 },
    monthWeekText: {
      flex: 1,
      textAlign: 'center',
      color: c.muted,
      fontSize: 10,
      fontWeight: '900'
    },
    monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    monthDay: {
      width: `${100 / 7}%`,
      height: 43,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 9
    },
    monthDayEmpty: { width: `${100 / 7}%`, height: 43 },
    activeMonthDay: { backgroundColor: coral },
    monthDayText: { color: c.text, fontSize: 12, fontWeight: '800' },
    todayMonthText: { color: coral },
    monthDot: {
      width: 4,
      height: 4,
      borderRadius: 4,
      backgroundColor: teal,
      marginTop: 3
    },
    monthDotActive: { backgroundColor: '#FFFFFF' },
    todayButton: { alignSelf: 'center', padding: 10, marginBottom: 20 },
    todayButtonText: { color: teal, fontSize: 11, fontWeight: '900' },

    addText: { color: coral, fontSize: 12, fontWeight: '900' },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      minHeight: 45,
      paddingHorizontal: 13,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      marginBottom: 13
    },
    searchInput: { flex: 1, color: c.text, fontSize: 12, paddingVertical: 9 },
    filterHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 9
    },
    filterTitle: { color: c.muted, fontSize: 10, fontWeight: '800' },
    filterList: { gap: 7, paddingBottom: 16 },
    filterChip: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card
    },
    activeFilterChip: { backgroundColor: teal, borderColor: teal },
    filterChipText: { color: c.muted, fontSize: 10, fontWeight: '800' },
    activeFilterChipText: { color: '#FFFFFF' },

    emptyCard: {
      alignItems: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 17,
      padding: 27
    },
    emptyIcon: {
      width: 60,
      height: 60,
      borderRadius: 18,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    emptyTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '900',
      marginTop: 13
    },
    emptyText: {
      color: c.muted,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 7
    },
    emptyButton: {
      backgroundColor: coral,
      borderRadius: 11,
      paddingHorizontal: 19,
      paddingVertical: 12,
      marginTop: 17
    },
    emptyButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },

    sessionCard: {
      flexDirection: 'row',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      padding: 12,
      marginBottom: 10
    },
    sessionTime: { width: 72, alignItems: 'center', paddingTop: 3 },
    timeText: { color: c.text, fontSize: 10, fontWeight: '900' },
    timeLine: {
      width: 2,
      height: 19,
      backgroundColor: c.border,
      marginVertical: 5
    },
    endTimeText: { color: c.muted, fontSize: 10 },
    sessionContent: {
      flex: 1,
      borderLeftWidth: 1,
      borderLeftColor: c.border,
      paddingLeft: 11
    },
    sessionTop: {
      flexDirection: 'row',
      alignItems: 'center'
    },
    sessionTitleArea: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 8
    },
    categoryIcon: {
      width: 35,
      height: 35,
      borderRadius: 10,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    sessionTitle: { color: c.text, fontSize: 12, fontWeight: '900' },
    completedTitle: { textDecorationLine: 'line-through', color: c.muted },
    sessionCategory: { color: c.muted, fontSize: 10, marginTop: 4 },
    repeatBadge: {
      color: teal,
      fontSize: 10,
      fontWeight: '800',
      marginTop: 4
    },

    actionButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 11
    },
    completionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 11,
      height: 34,
      borderRadius: 9,
      backgroundColor: '#168F8318',
      borderWidth: 1,
      borderColor: '#168F8340'
    },
    completionButtonText: {
      color: teal,
      fontSize: 11,
      fontWeight: '900'
    },
    completedButton: {
      backgroundColor: teal,
      borderColor: teal
    },
    completedButtonText: {
      color: '#FFFFFF'
    },
    actionButton: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    notes: {
      color: c.muted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 10
    },

    insightCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      padding: 14,
      marginTop: 14
    },
    insightIcon: {
      width: 39,
      height: 39,
      borderRadius: 12,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    insightTitle: { color: c.text, fontSize: 12, fontWeight: '900' },
    insightText: {
      color: c.muted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 4
    },
    tipCard: {
      flexDirection: 'row',
      gap: 12,
      backgroundColor: c.soft,
      borderRadius: 15,
      padding: 15,
      marginTop: 12
    },
    tipEmoji: { fontSize: 24 },
    tipTitle: { color: c.text, fontSize: 13, fontWeight: '900' },
    tipText: {
      color: c.muted,
      fontSize: 11,
      lineHeight: 18,
      marginTop: 5
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'flex-end'
    },
    modalCard: {
      maxHeight: '90%',
      backgroundColor: c.card,
      borderTopLeftRadius: 23,
      borderTopRightRadius: 23,
      padding: 21,
      paddingBottom: 30
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 18
    },
    modalTitle: { color: c.text, fontSize: 20, fontWeight: '900' },
    modalSubtitle: { color: c.muted, fontSize: 11, marginTop: 4 },
    closeButton: {
      width: 37,
      height: 37,
      borderRadius: 11,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    inputLabel: {
      color: c.text,
      fontSize: 12,
      fontWeight: '800',
      marginTop: 14,
      marginBottom: 8
    },
    input: {
      minHeight: 46,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.background,
      color: c.text,
      paddingHorizontal: 13,
      fontSize: 13
    },
    categoryList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    categoryOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 10,
      paddingHorizontal: 11,
      paddingVertical: 10
    },
    activeCategory: { backgroundColor: teal, borderColor: teal },
    categoryText: { color: c.muted, fontSize: 11, fontWeight: '800' },
    activeCategoryText: { color: '#FFFFFF' },
    repeatOptions: { flexDirection: 'row', gap: 8 },
    repeatOption: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.background
    },
    activeRepeatOption: { backgroundColor: teal, borderColor: teal },
    repeatOptionText: { color: c.muted, fontSize: 12, fontWeight: '800' },
    activeRepeatOptionText: { color: '#FFFFFF' },
    timeInputs: { flexDirection: 'row', gap: 12 },
    timeSelector: {
      minHeight: 46,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 11,
      backgroundColor: c.background
    },
    timePartInput: {
      width: 43,
      color: c.text,
      textAlign: 'center',
      fontSize: 16,
      fontWeight: '800',
      paddingVertical: 8
    },
    timeColon: { color: c.text, fontSize: 17, fontWeight: '900' },
    periodSelector: { flexDirection: 'row', gap: 7, marginTop: 8 },
    periodButton: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 9
    },
    activePeriod: { backgroundColor: teal, borderColor: teal },
    periodText: { color: c.muted, fontSize: 11, fontWeight: '900' },
    activePeriodText: { color: '#FFFFFF' },
    notesInput: { minHeight: 85, paddingTop: 12, marginBottom: 18 },
    saveButton: {
      minHeight: 49,
      backgroundColor: coral,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12
    },
    saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },

    goalModalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'center',
      padding: 22
    },
    goalModalCard: {
      backgroundColor: c.card,
      borderRadius: 20,
      padding: 20
    }
  })
}
