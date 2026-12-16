import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Activity,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  RefreshCw,
  Target,
  TrendingUp,
  WifiOff
} from 'lucide-react-native'
import { useAppTheme } from '../../context/ThemeContext'
import API from '../../services/api'

const CORAL = '#E97860'
const TEAL = '#168F83'

const CATEGORY_CONFIG = {
  Study: { color: TEAL, icon: BookOpen },
  Exercise: { color: '#E9A23B', icon: Activity },
  Health: { color: '#40A77A', icon: Activity },
  Break: { color: '#8B7BE8', icon: Clock },
  Sleep: { color: '#6488C7', icon: Clock },
  Meals: { color: '#D68A45', icon: Activity },
  Personal: { color: '#C47AC4', icon: Target },
  Other: { color: '#89919D', icon: CalendarDays }
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const FULL_DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

const pad = value => String(value).padStart(2, '0')

const getDateKey = date =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

const parseDate = value => {
  if (!value) return null

  const date = new Date(`${value}T00:00:00`)

  return Number.isNaN(date.getTime()) ? null : date
}

const addDays = (date, amount) => {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}

const getMonday = date => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)

  const day = result.getDay()
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1))

  return result
}

const formatShortDate = date =>
  `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`

const formatRange = (start, end) =>
  `${formatShortDate(start)} - ${formatShortDate(end)}`

const getDuration = (startTime, endTime) => {
  if (!startTime || !endTime) return 0

  const [startHour, startMinute] = startTime.split(':').map(Number)
  const [endHour, endMinute] = endTime.split(':').map(Number)

  const start = startHour * 60 + startMinute
  const end = endHour * 60 + endMinute

  return end > start ? end - start : 0
}

const formatHours = minutes => {
  const hours = Math.floor(minutes / 60)
  const remaining = Math.round(minutes % 60)

  if (hours === 0) return `${remaining}m`
  if (remaining === 0) return `${hours}h`

  return `${hours}h ${remaining}m`
}

const getCategory = category => {
  if (!category) return 'Other'

  return CATEGORY_CONFIG[category] ? category : 'Other'
}

const isScheduleOnDate = (schedule, date) => {
  const originalDate = parseDate(schedule.date)
  if (!originalDate) return false

  const current = new Date(date)
  current.setHours(0, 0, 0, 0)

  originalDate.setHours(0, 0, 0, 0)

  if (current < originalDate) return false

  const repeat = schedule.repeat || 'Never'

  if (repeat === 'Never') {
    return getDateKey(current) === getDateKey(originalDate)
  }

  if (repeat === 'Daily') return true

  if (repeat === 'Weekly') {
    return current.getDay() === originalDate.getDay()
  }

  return false
}

const isScheduleCompleted = (schedule, date) => {
  const dateKey = getDateKey(date)

  if (Array.isArray(schedule.completedDates)) {
    if (schedule.completedDates.includes(dateKey)) return true
  }

  if ((schedule.repeat || 'Never') === 'Never') {
    return Boolean(schedule.completed)
  }

  return false
}

const isRoutineOnDate = (routine, date) => {
  if (!Array.isArray(routine.days)) return false

  return routine.days.includes(date.getDay())
}

const isRoutineCompleted = (routine, date) => {
  const dateKey = getDateKey(date)

  return (
    Array.isArray(routine.completedDates) &&
    routine.completedDates.includes(dateKey)
  )
}

const buildDayData = (date, schedules, routines) => {
  const activities = []

  schedules.forEach(schedule => {
    if (!isScheduleOnDate(schedule, date)) return

    const duration = getDuration(schedule.startTime, schedule.endTime)

    activities.push({
      id: `schedule-${schedule._id}`,
      title: schedule.title || 'Untitled activity',
      category: getCategory(schedule.category),
      duration,
      completed: isScheduleCompleted(schedule, date),
      source: 'schedule'
    })
  })

  routines.forEach(routine => {
    if (!isRoutineOnDate(routine, date)) return

    const duration = getDuration(routine.startTime, routine.endTime)

    activities.push({
      id: `routine-${routine._id}`,
      title: routine.title || 'Untitled routine',
      category: getCategory(routine.category),
      duration,
      completed: isRoutineCompleted(routine, date),
      source: 'routine'
    })
  })

  const studyMinutes = activities
    .filter(item => item.category === 'Study')
    .reduce((total, item) => total + item.duration, 0)

  const completedCount = activities.filter(item => item.completed).length

  return {
    date: new Date(date),
    dateKey: getDateKey(date),
    activities,
    totalActivities: activities.length,
    completedActivities: completedCount,
    studyMinutes,
    completionRate: activities.length
      ? Math.round((completedCount / activities.length) * 100)
      : 0
  }
}

export default function Analytics () {
  const { isDark, colors } = useAppTheme()

  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark])

  const [schedules, setSchedules] = useState([])
  const [routines, setRoutines] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  const [today, setToday] = useState(() => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    return date
  })

  const currentMonday = useMemo(() => getMonday(today), [today])

  const selectedMonday = useMemo(
    () => addDays(currentMonday, weekOffset * 7),
    [currentMonday, weekOffset]
  )

  const selectedSunday = useMemo(
    () => addDays(selectedMonday, 6),
    [selectedMonday]
  )

  const isCurrentWeek = weekOffset === 0

  const fetchAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    const results = await Promise.allSettled([
      API.get('/schedule'),
      API.get('/daily-routines')
    ])

    const scheduleResult = results[0]
    const routineResult = results[1]

    let scheduleSuccess = false
    let routineSuccess = false

    if (scheduleResult.status === 'fulfilled') {
      const response = scheduleResult.value.data
      const data = response?.data || response

      setSchedules(Array.isArray(data?.schedules) ? data.schedules : [])

      scheduleSuccess = true
    }

    if (routineResult.status === 'fulfilled') {
      const response = routineResult.value.data
      const data = response?.data || response

      setRoutines(Array.isArray(data?.routines) ? data.routines : [])

      routineSuccess = true
    }

    if (!scheduleSuccess && !routineSuccess) {
      setError('Unable to load analytics data. Please try again.')
    } else if (!scheduleSuccess || !routineSuccess) {
      setError(
        'Some analytics data could not be loaded. Showing available data.'
      )
    }

    const refreshedDate = new Date()
    refreshedDate.setHours(0, 0, 0, 0)
    setToday(refreshedDate)

    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(selectedMonday, index)

      return buildDayData(date, schedules, routines)
    })
  }, [selectedMonday, schedules, routines])

  const todayData = useMemo(
    () => buildDayData(today, schedules, routines),
    [today, schedules, routines]
  )

  const analytics = useMemo(() => {
    const totalStudyMinutes = weeklyData.reduce(
      (total, day) => total + day.studyMinutes,
      0
    )

    const totalActivities = weeklyData.reduce(
      (total, day) => total + day.totalActivities,
      0
    )

    const completedActivities = weeklyData.reduce(
      (total, day) => total + day.completedActivities,
      0
    )

    const plannedMinutes = weeklyData.reduce(
      (total, day) =>
        total +
        day.activities.reduce((sum, activity) => sum + activity.duration, 0),
      0
    )

    const completionRate = totalActivities
      ? Math.round((completedActivities / totalActivities) * 100)
      : 0

    const productiveDay = [...weeklyData].sort(
      (a, b) => b.studyMinutes - a.studyMinutes
    )[0]

    const maxStudyMinutes = Math.max(
      ...weeklyData.map(day => day.studyMinutes),
      60
    )

    const categoryTotals = {}

    weeklyData.forEach(day => {
      day.activities.forEach(activity => {
        const category = activity.category

        if (!categoryTotals[category]) {
          categoryTotals[category] = {
            minutes: 0,
            count: 0
          }
        }

        categoryTotals[category].minutes += activity.duration
        categoryTotals[category].count += 1
      })
    })

    const categories = Object.entries(categoryTotals)
      .map(([name, data]) => ({
        name,
        ...data
      }))
      .sort((a, b) => b.minutes - a.minutes)

    const activeDays = weeklyData.filter(day => day.studyMinutes > 0).length

    return {
      totalStudyMinutes,
      totalActivities,
      completedActivities,
      completionRate,
      plannedMinutes,
      productiveDay,
      maxStudyMinutes,
      categories,
      activeDays,
      dailyAverage: Math.round(totalStudyMinutes / 7)
    }
  }, [weeklyData])

  const canGoNext = weekOffset < 0

  const changeWeek = direction => {
    setWeekOffset(previous => {
      const next = previous + direction
      return Math.min(0, next)
    })
  }

  const dailyGoal = 8 * 60

  const goalProgress = Math.min(
    100,
    Math.round((todayData.studyMinutes / dailyGoal) * 100)
  )

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color={CORAL} />
          <Text style={styles.loadingText}>Loading analytics...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchAnalytics(true)}
            tintColor={CORAL}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>Study Analytics</Text>
            <Text style={styles.subtitle}>Track your learning progress</Text>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => fetchAnalytics(true)}
          >
            <RefreshCw size={19} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.weekCard}>
          <TouchableOpacity
            style={styles.weekArrow}
            onPress={() => changeWeek(-1)}
          >
            <ChevronLeft size={21} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.weekInfo}>
            <Text style={styles.weekTitle}>
              {isCurrentWeek ? 'This Week' : 'Previous Week'}
            </Text>

            <Text style={styles.weekDates}>
              {formatRange(selectedMonday, selectedSunday)}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.weekArrow, !canGoNext && styles.disabledArrow]}
            disabled={!canGoNext}
            onPress={() => changeWeek(1)}
          >
            <ChevronRight
              size={21}
              color={canGoNext ? colors.text : colors.muted}
            />
          </TouchableOpacity>
        </View>

        {!!error && (
          <View style={styles.errorBanner}>
            <WifiOff size={18} color={CORAL} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.statsGrid}>
          <StatCard
            styles={styles}
            colors={colors}
            icon={Clock}
            title='Study Time'
            value={formatHours(analytics.totalStudyMinutes)}
            subtitle='This week'
            color={TEAL}
          />

          <StatCard
            styles={styles}
            colors={colors}
            icon={Activity}
            title='Activities'
            value={String(analytics.totalActivities)}
            subtitle='Planned activities'
            color='#8B7BE8'
          />

          <StatCard
            styles={styles}
            colors={colors}
            icon={CheckCircle2}
            title='Completion'
            value={`${analytics.completionRate}%`}
            subtitle={`${analytics.completedActivities} completed`}
            color='#40A77A'
          />

          <StatCard
            styles={styles}
            colors={colors}
            icon={Flame}
            title='Best Day'
            value={
              analytics.productiveDay?.studyMinutes
                ? formatHours(analytics.productiveDay.studyMinutes)
                : '0m'
            }
            subtitle={
              analytics.productiveDay?.studyMinutes
                ? analytics.productiveDay.date.toLocaleDateString('en-US', {
                    weekday: 'long'
                  })
                : 'No study data'
            }
            color={CORAL}
          />
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Weekly Study Hours</Text>
              <Text style={styles.sectionSubtitle}>
                Your daily study activity
              </Text>
            </View>

            <View style={styles.smallIcon}>
              <TrendingUp size={19} color={TEAL} />
            </View>
          </View>

          <View style={styles.chart}>
            {weeklyData.map((day, index) => {
              const height = day.studyMinutes
                ? Math.max(
                    8,
                    (day.studyMinutes / analytics.maxStudyMinutes) * 125
                  )
                : 4

              const isToday = getDateKey(day.date) === getDateKey(today)

              return (
                <View key={day.dateKey} style={styles.chartColumn}>
                  <Text style={styles.barValue}>
                    {day.studyMinutes ? formatHours(day.studyMinutes) : ''}
                  </Text>

                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height,
                          backgroundColor: isToday ? CORAL : TEAL
                        }
                      ]}
                    />
                  </View>

                  <Text
                    style={[styles.chartDay, isToday && styles.currentDayText]}
                  >
                    {DAY_NAMES[index]}
                  </Text>
                </View>
              )
            })}
          </View>

          <View style={styles.chartFooter}>
            <Text style={styles.footerLabel}>Weekly total</Text>
            <Text style={styles.footerValue}>
              {formatHours(analytics.totalStudyMinutes)}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Daily Performance</Text>
              <Text style={styles.sectionSubtitle}>
                Study time for each day
              </Text>
            </View>

            <CalendarDays size={20} color={TEAL} />
          </View>

          {weeklyData.map(day => {
            const percentage = Math.min(
              100,
              Math.round((day.studyMinutes / dailyGoal) * 100)
            )

            return (
              <View key={day.dateKey} style={styles.performanceRow}>
                <View style={styles.performanceDate}>
                  <Text style={styles.performanceDay}>
                    {FULL_DAY_NAMES[day.date.getDay()].slice(0, 3)}
                  </Text>
                  <Text style={styles.performanceDateText}>
                    {formatShortDate(day.date)}
                  </Text>
                </View>

                <View style={styles.performanceProgress}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[styles.progressFill, { width: `${percentage}%` }]}
                    />
                  </View>
                </View>

                <Text style={styles.performanceHours}>
                  {formatHours(day.studyMinutes)}
                </Text>
              </View>
            )
          })}
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Activity Breakdown</Text>
              <Text style={styles.sectionSubtitle}>Time spent by category</Text>
            </View>

            <Target size={20} color={CORAL} />
          </View>

          {analytics.categories.length === 0 ? (
            <EmptyState
              styles={styles}
              message='No activity data available for this week.'
            />
          ) : (
            analytics.categories.map(category => {
              const config =
                CATEGORY_CONFIG[category.name] || CATEGORY_CONFIG.Other

              const percentage = analytics.plannedMinutes
                ? Math.round(
                    (category.minutes / analytics.plannedMinutes) * 100
                  )
                : 0

              const Icon = config.icon

              return (
                <View key={category.name} style={styles.categoryRow}>
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: `${config.color}18` }
                    ]}
                  >
                    <Icon size={18} color={config.color} />
                  </View>

                  <View style={styles.categoryContent}>
                    <View style={styles.categoryTop}>
                      <Text style={styles.categoryName}>{category.name}</Text>
                      <Text style={styles.categoryTime}>
                        {formatHours(category.minutes)}
                      </Text>
                    </View>

                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${percentage}%`,
                            backgroundColor: config.color
                          }
                        ]}
                      />
                    </View>

                    <Text style={styles.categoryMeta}>
                      {category.count} activities · {percentage}%
                    </Text>
                  </View>
                </View>
              )
            })
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Today's Overview</Text>
              <Text style={styles.sectionSubtitle}>
                Your current day's progress
              </Text>
            </View>

            <Award size={21} color={CORAL} />
          </View>

          <View style={styles.todayStats}>
            <View style={styles.todayStat}>
              <View
                style={[styles.todayIcon, { backgroundColor: `${TEAL}18` }]}
              >
                <Clock size={20} color={TEAL} />
              </View>

              <Text style={styles.todayValue}>
                {formatHours(todayData.studyMinutes)}
              </Text>
              <Text style={styles.todayLabel}>Study time</Text>
            </View>

            <View style={styles.todayDivider} />

            <View style={styles.todayStat}>
              <View
                style={[styles.todayIcon, { backgroundColor: `${CORAL}18` }]}
              >
                <CheckCircle2 size={20} color={CORAL} />
              </View>

              <Text style={styles.todayValue}>
                {todayData.completedActivities}/{todayData.totalActivities}
              </Text>
              <Text style={styles.todayLabel}>Completed</Text>
            </View>

            <View style={styles.todayDivider} />

            <View style={styles.todayStat}>
              <View
                style={[styles.todayIcon, { backgroundColor: '#8B7BE818' }]}
              >
                <Target size={20} color='#8B7BE8' />
              </View>

              <Text style={styles.todayValue}>{todayData.completionRate}%</Text>
              <Text style={styles.todayLabel}>Progress</Text>
            </View>
          </View>

          <View style={styles.goalSection}>
            <View style={styles.goalHeader}>
              <Text style={styles.goalTitle}>Daily Study Goal</Text>
              <Text style={styles.goalValue}>
                {formatHours(todayData.studyMinutes)} / 8h
              </Text>
            </View>

            <View style={styles.goalTrack}>
              <View style={[styles.goalFill, { width: `${goalProgress}%` }]} />
            </View>

            <Text style={styles.goalCaption}>
              {goalProgress >= 100
                ? 'Great work! You completed your daily study goal.'
                : `${goalProgress}% of your daily study goal completed.`}
            </Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <TrendingUp size={21} color={TEAL} />
          </View>

          <View style={styles.summaryContent}>
            <Text style={styles.summaryTitle}>Weekly Summary</Text>

            <Text style={styles.summaryText}>
              You studied for {formatHours(analytics.totalStudyMinutes)} this
              week across {analytics.activeDays} active days. Your daily average
              is {formatHours(analytics.dailyAverage)}.
            </Text>
          </View>
        </View>

        <Text style={styles.bottomNote}>
          Analytics are calculated from your saved Schedule and Daily Routine.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

function StatCard ({
  styles,
  colors,
  icon: Icon,
  title,
  value,
  subtitle,
  color
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: `${color}18` }]}>
        <Icon size={19} color={color} />
      </View>

      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statSubtitle}>{subtitle}</Text>
    </View>
  )
}

function EmptyState ({ styles, message }) {
  return (
    <View style={styles.emptyState}>
      <Activity size={25} color='#89919D' />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  )
}

function createStyles (colors, isDark) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background
    },
    scrollContent: {
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: 35
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12
    },
    loadingText: {
      color: colors.muted,
      fontSize: 14,
      fontWeight: '500'
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20
    },
    heading: {
      fontSize: 25,
      fontWeight: '800',
      color: colors.text
    },
    subtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 4
    },
    refreshButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border
    },
    weekCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16
    },
    weekArrow: {
      width: 37,
      height: 37,
      borderRadius: 12,
      backgroundColor: colors.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    disabledArrow: {
      opacity: 0.35
    },
    weekInfo: {
      alignItems: 'center'
    },
    weekTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text
    },
    weekDates: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 4
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: 12,
      backgroundColor: `${CORAL}15`,
      marginBottom: 15
    },
    errorText: {
      flex: 1,
      fontSize: 12,
      color: colors.text,
      lineHeight: 18
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 12,
      marginBottom: 17
    },
    statCard: {
      width: '48.2%',
      backgroundColor: colors.card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14
    },
    statIcon: {
      width: 37,
      height: 37,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12
    },
    statTitle: {
      fontSize: 12,
      color: colors.muted,
      fontWeight: '600'
    },
    statValue: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.text,
      marginTop: 5
    },
    statSubtitle: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 4
    },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 16
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text
    },
    sectionSubtitle: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 4
    },
    smallIcon: {
      width: 37,
      height: 37,
      borderRadius: 12,
      backgroundColor: `${TEAL}15`,
      alignItems: 'center',
      justifyContent: 'center'
    },
    chart: {
      height: 180,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between'
    },
    chartColumn: {
      flex: 1,
      alignItems: 'center',
      height: '100%',
      justifyContent: 'flex-end'
    },
    barValue: {
      fontSize: 9,
      color: colors.muted,
      marginBottom: 7,
      height: 13
    },
    barTrack: {
      height: 130,
      width: 22,
      justifyContent: 'flex-end',
      alignItems: 'center',
      borderRadius: 8,
      backgroundColor: colors.soft,
      overflow: 'hidden'
    },
    bar: {
      width: '100%',
      borderRadius: 8,
      minHeight: 3
    },
    chartDay: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 9,
      fontWeight: '600'
    },
    currentDayText: {
      color: CORAL,
      fontWeight: '800'
    },
    chartFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 16,
      paddingTop: 13
    },
    footerLabel: {
      color: colors.muted,
      fontSize: 12
    },
    footerValue: {
      color: colors.text,
      fontWeight: '800',
      fontSize: 14
    },
    performanceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 17,
      gap: 12
    },
    performanceDate: {
      width: 48
    },
    performanceDay: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 12
    },
    performanceDateText: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 3
    },
    performanceProgress: {
      flex: 1
    },
    progressTrack: {
      height: 8,
      backgroundColor: colors.soft,
      borderRadius: 10,
      overflow: 'hidden'
    },
    progressFill: {
      height: '100%',
      backgroundColor: TEAL,
      borderRadius: 10
    },
    performanceHours: {
      width: 48,
      textAlign: 'right',
      fontSize: 11,
      fontWeight: '700',
      color: colors.text
    },
    categoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 18
    },
    categoryIcon: {
      width: 39,
      height: 39,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center'
    },
    categoryContent: {
      flex: 1
    },
    categoryTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8
    },
    categoryName: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700'
    },
    categoryTime: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '700'
    },
    categoryMeta: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 5
    },
    emptyState: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 25,
      gap: 10
    },
    emptyText: {
      color: colors.muted,
      fontSize: 12,
      textAlign: 'center'
    },
    todayStats: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingVertical: 8
    },
    todayStat: {
      flex: 1,
      alignItems: 'center'
    },
    todayIcon: {
      width: 39,
      height: 39,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 9
    },
    todayValue: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.text
    },
    todayLabel: {
      fontSize: 10,
      color: colors.muted,
      marginTop: 4
    },
    todayDivider: {
      width: 1,
      height: 55,
      backgroundColor: colors.border
    },
    goalSection: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 18,
      paddingTop: 17
    },
    goalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 11
    },
    goalTitle: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 13
    },
    goalValue: {
      color: TEAL,
      fontWeight: '800',
      fontSize: 12
    },
    goalTrack: {
      height: 10,
      borderRadius: 10,
      backgroundColor: colors.soft,
      overflow: 'hidden'
    },
    goalFill: {
      height: '100%',
      backgroundColor: TEAL,
      borderRadius: 10
    },
    goalCaption: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 9
    },
    summaryCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 15,
      backgroundColor: `${TEAL}12`,
      borderRadius: 16,
      marginBottom: 15
    },
    summaryIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: `${TEAL}18`,
      alignItems: 'center',
      justifyContent: 'center'
    },
    summaryContent: {
      flex: 1
    },
    summaryTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 5
    },
    summaryText: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 19
    },
    bottomNote: {
      textAlign: 'center',
      color: colors.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 2,
      marginBottom: 10
    }
  })
}
