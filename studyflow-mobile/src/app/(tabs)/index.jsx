import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useAppTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import API from '../../services/api'

import {
  GraduationCap,
  Bell,
  BookOpen,
  Clock3,
  CheckCircle2,
  TrendingUp,
  CalendarDays,
  CalendarClock,
  ClipboardList,
  Flag,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  X,
  Sun,
  Coffee,
  Dumbbell,
  Utensils,
  UserCircle,
  BedDouble,
  CircleHelp,
  ListTodo,
  Moon,
  Settings,
  LogOut,
  BarChart3
} from 'lucide-react-native'

const coral = '#E97860'
const teal = '#168F83'

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatDate = value => {
  if (!value) return 'No due date'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'No due date'

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short'
  })
}

const formatTime = value => {
  if (!value) return '--:--'

  const match = String(value).match(/^(\d{1,2}):(\d{2})$/)

  if (!match) return value

  const hours = Number(match[1])
  const minutes = match[2]
  const period = hours >= 12 ? 'PM' : 'AM'
  const formattedHour = hours % 12 || 12

  return `${String(formattedHour).padStart(2, '0')}:${minutes} ${period}`
}

const getDuration = (start, end) => {
  if (!start || !end) return 'Time not set'

  const [startHour, startMinute] = start.split(':').map(Number)
  const [endHour, endMinute] = end.split(':').map(Number)

  if ([startHour, startMinute, endHour, endMinute].some(Number.isNaN)) {
    return 'Time not set'
  }

  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute)

  if (minutes < 0) minutes += 24 * 60

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours && remainingMinutes) return `${hours}h ${remainingMinutes}m`
  if (hours) return `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`

  return `${remainingMinutes} min`
}

const getCategoryIcon = category => {
  const icons = {
    Study: BookOpen,
    Morning: Sun,
    Health: Dumbbell,
    Meals: Utensils,
    Break: Coffee,
    Personal: UserCircle,
    Sleep: BedDouble,
    Exercise: Dumbbell,
    Other: CircleHelp
  }

  return icons[category] || BookOpen
}

const getCategoryColor = category => {
  const categoryColors = {
    Study: coral,
    Morning: '#D99B42',
    Health: teal,
    Meals: '#D99B42',
    Break: teal,
    Personal: coral,
    Sleep: teal,
    Exercise: teal,
    Other: '#D99B42'
  }

  return categoryColors[category] || coral
}

const getPriorityColor = priority => {
  if (priority === 'High') return coral
  if (priority === 'Low') return teal
  return '#D99B42'
}

const getProfileImage = user => {
  if (!user) return null

  const photo =
    user.profilePhoto ||
    user.profileImage ||
    user.avatar ||
    user.photoURL ||
    user.image

  if (typeof photo === 'string') return photo

  if (photo && typeof photo === 'object') {
    return photo.url || photo.secure_url || photo.uri || photo.path || null
  }

  return null
}

const getInitials = user => {
  const first = user?.firstName || user?.name?.split(' ')?.[0] || ''
  const last =
    user?.lastName || user?.name?.split(' ')?.slice(1).join(' ') || ''

  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || 'S'
}

const getScheduleStatus = item => {
  if (item.completed) {
    return { label: 'Completed', color: teal }
  }

  const now = new Date()
  const today = getLocalDate()
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`

  if (item.occurrenceDate && item.occurrenceDate < today) {
    return { label: 'Missed', color: coral }
  }

  if (
    item.startTime &&
    item.endTime &&
    currentTime >= item.startTime &&
    currentTime <= item.endTime
  ) {
    return { label: 'In Progress', color: teal }
  }

  if (item.endTime && currentTime > item.endTime) {
    return { label: 'Missed', color: coral }
  }

  return { label: 'Upcoming', color: '#D99B42' }
}

export default function DashboardScreen () {
  const router = useRouter()
  const { isDark, colors, toggleTheme } = useAppTheme()
  const { user: authUser, logout: clearAuthSession } = useAuth()
  const { notifications = [] } = useAppData()

  const unreadCount = notifications.filter(
    notification => !notification.read
  ).length

  const [dashboard, setDashboard] = useState(null)
  const [profile, setProfile] = useState(authUser || null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [profileMenuVisible, setProfileMenuVisible] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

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

  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark])

  const fetchDashboard = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) {
          setLoading(true)
        } else {
          setRefreshing(true)
        }

        setError('')

        const dashboardResponse = await API.get('/dashboard/overview', {
          params: { date: getLocalDate() }
        })

        const dashboardData =
          dashboardResponse.data?.data || dashboardResponse.data

        if (!dashboardData?.success) {
          throw new Error(
            dashboardData?.message || 'Unable to load dashboard data.'
          )
        }

        setDashboard(dashboardData)

        // Fetch latest logged-in user profile.
        try {
          const profileResponse = await API.get('/auth/me')

          const latestUser =
            profileResponse.data?.user ||
            profileResponse.data?.data?.user ||
            profileResponse.data?.profile ||
            profileResponse.data?.data ||
            profileResponse.data

          if (
            latestUser &&
            (latestUser.firstName || latestUser.email || latestUser.name)
          ) {
            setProfile(latestUser)
          } else if (authUser) {
            setProfile(authUser)
          }
        } catch (profileError) {
          console.log(
            'Profile fetch error:',
            profileError.response?.data || profileError.message
          )

          if (authUser) setProfile(authUser)
        }
      } catch (err) {
        console.log('Dashboard fetch error:', err.response?.data || err.message)

        setError(
          err.response?.data?.message ||
            err.message ||
            'Unable to load dashboard. Please try again.'
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [authUser]
  )

  useEffect(() => {
    if (authUser) setProfile(authUser)
  }, [authUser])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  const stats = dashboard?.stats || {}
  const todayData = dashboard?.today || {}

  const todaySchedule = todayData.schedule || []
  const todayRoutines = todayData.routines || []
  const upcomingTasks = dashboard?.upcomingTasks || []

  const weeklyStudyData = Array.isArray(dashboard?.weeklyStudyData)
    ? dashboard.weeklyStudyData
    : []

  const subjectsCount = stats.totalSubjects ?? 0
  const studyHours = Number(stats.weeklyStudyHours ?? 0)
  const completedTasks = stats.completedTasks ?? 0
  const productivity = stats.productivity ?? 0

  const weeklyTotal = Number(
    stats.weeklyStudyHours ??
      weeklyStudyData.reduce((total, day) => total + Number(day.hours || 0), 0)
  )

  const mostProductiveDay = weeklyStudyData.reduce(
    (best, day) =>
      Number(day.hours || 0) > best.hours
        ? {
            day: day.day || '--',
            hours: Number(day.hours || 0)
          }
        : best,
    { day: '--', hours: 0 }
  )

  const totalTodayActivities =
    (todayData.totalSchedule || 0) + (todayData.totalRoutines || 0)

  const completedTodayActivities =
    (todayData.completedSchedule || 0) + (todayData.completedRoutines || 0)

  const todayCompletion = totalTodayActivities
    ? Math.round((completedTodayActivities / totalTodayActivities) * 100)
    : 0

  const displayName = profile
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() ||
      profile.name ||
      profile.fullName ||
      'Student'
    : 'Student'

  const profileEmail = profile?.email || 'Welcome to StudyFlow'
  const profileImage = getProfileImage(profile)
  const initials = getInitials(profile)

  const openProfile = () => {
    setProfileMenuVisible(false)
    router.push('/(tabs)/profile')
  }

  const openSettings = () => {
    setProfileMenuVisible(false)
    router.push('/(tabs)/settings')
  }

  const openAnalytics = () => {
    router.push('/(tabs)/analytics')
  }

  const logout = () => {
    setProfileMenuVisible(false)

    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          if (loggingOut) return

          try {
            setLoggingOut(true)
            await clearAuthSession()
          } catch (err) {
            setLoggingOut(false)
            Alert.alert(
              'Logout Failed',
              'Unable to logout right now. Please try again.'
            )
          }
        }
      }
    ])
  }

  const renderAvatar = (size = 40) => {
    if (profileImage) {
      return (
        <Image
          source={{ uri: profileImage }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.soft
          }}
        />
      )
    }

    return (
      <View
        style={[
          styles.avatarFallback,
          {
            width: size,
            height: size,
            borderRadius: size / 2
          }
        ]}
      >
        <Text style={styles.avatarInitials}>{initials}</Text>
      </View>
    )
  }

  const renderScheduleCard = (item, index, isRoutine = false) => {
    const Icon = getCategoryIcon(item.category)
    const iconColor = getCategoryColor(item.category)

    const status = isRoutine
      ? {
          label: item.completed ? 'Completed' : 'Routine',
          color: item.completed ? teal : '#D99B42'
        }
      : getScheduleStatus(item)

    return (
      <TouchableOpacity
        key={`${isRoutine ? 'routine' : 'schedule'}-${item._id || index}`}
        style={styles.scheduleCard}
        activeOpacity={0.8}
        onPress={() =>
          router.push(isRoutine ? '/(tabs)/daily-routine' : '/(tabs)/schedule')
        }
      >
        <View style={styles.scheduleTime}>
          <Text style={styles.scheduleStartTime}>
            {formatTime(item.startTime)}
          </Text>
          <Text style={styles.scheduleEndTime}>{formatTime(item.endTime)}</Text>
        </View>

        <View style={styles.timelineContainer}>
          <View style={[styles.timelineDot, { backgroundColor: iconColor }]} />
          <View style={styles.timelineLine} />
        </View>

        <View style={styles.scheduleDetails}>
          <View
            style={[styles.scheduleIcon, { backgroundColor: `${iconColor}18` }]}
          >
            <Icon size={21} color={iconColor} />
          </View>

          <View style={styles.scheduleInfo}>
            <Text style={styles.scheduleTitle} numberOfLines={1}>
              {item.title || item.category || 'Activity'}
            </Text>

            <Text style={styles.scheduleSubtitle} numberOfLines={1}>
              {isRoutine
                ? item.description || item.category
                : item.subject || item.category}
            </Text>

            <View style={styles.scheduleMeta}>
              <View style={styles.durationInfo}>
                <Clock3 size={12} color={colors.muted} />
                <Text style={styles.durationText}>
                  {getDuration(item.startTime, item.endTime)}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: `${status.color}18` }
                ]}
              >
                <Text style={[styles.statusText, { color: status.color }]}>
                  {status.label}
                </Text>
              </View>
            </View>
          </View>

          <ArrowUpRight size={17} color={colors.muted} />
        </View>
      </TouchableOpacity>
    )
  }

  if (loading && !dashboard) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size='large' color={coral} />
          <Text style={styles.loadingTitle}>Loading your dashboard...</Text>
          <Text style={styles.loadingSubtitle}>
            Getting your latest study progress and activities.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  if (error && !dashboard) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.centerContainer}>
          <AlertCircle size={42} color={coral} />
          <Text style={styles.errorTitle}>Unable to Load Dashboard</Text>
          <Text style={styles.errorMessage}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchDashboard(true)}
          >
            <RefreshCw size={17} color='#FFFFFF' />
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchDashboard(false)}
            tintColor={coral}
            colors={[coral, teal]}
          />
        }
      >
        {/* HEADER */}

        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <GraduationCap size={23} color='#FFFFFF' />
            </View>

            <View>
              <Text style={styles.brandName}>
                <Text style={{ color: colors.text }}>Study</Text>
                <Text style={{ color: coral }}>Flow</Text>
              </Text>

              <Text style={styles.brandSubtitle}>STUDENT DASHBOARD</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.push('/(tabs)/notifications')}
              activeOpacity={0.8}
            >
              <Bell size={19} color={colors.text} />

              {unreadCount > 0 && (
                <View pointerEvents='none' style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.headerButton} onPress={toggleTheme}>
              {isDark ? (
                <Sun size={19} color='#E9A23B' />
              ) : (
                <Moon size={19} color={colors.text} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => setProfileMenuVisible(true)}
            >
              {renderAvatar(32)}
            </TouchableOpacity>
          </View>
        </View>

        {/* PROFILE DROPDOWN */}

        <Modal
          visible={profileMenuVisible}
          transparent
          animationType='fade'
          onRequestClose={() => setProfileMenuVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setProfileMenuVisible(false)}
          >
            <View
              style={styles.profileDropdown}
              onStartShouldSetResponder={() => true}
            >
              <View style={styles.dropdownHeader}>
                {renderAvatar(48)}

                <View style={styles.dropdownUserInfo}>
                  <Text style={styles.dropdownName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <Text style={styles.dropdownEmail} numberOfLines={1}>
                    {profileEmail}
                  </Text>
                </View>

                <TouchableOpacity onPress={() => setProfileMenuVisible(false)}>
                  <X size={19} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <View style={styles.dropdownDivider} />

              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={openProfile}
              >
                <UserCircle size={19} color={teal} />
                <Text style={styles.dropdownItemText}>My Profile</Text>
                <ArrowRight size={16} color={colors.muted} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={openSettings}
              >
                <Settings size={19} color={teal} />
                <Text style={styles.dropdownItemText}>Settings</Text>
                <ArrowRight size={16} color={colors.muted} />
              </TouchableOpacity>

              <View style={styles.dropdownDivider} />

              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={logout}
                disabled={loggingOut}
              >
                {loggingOut ? (
                  <ActivityIndicator size='small' color={coral} />
                ) : (
                  <LogOut size={19} color={coral} />
                )}

                <Text style={[styles.dropdownItemText, { color: coral }]}>
                  {loggingOut ? 'Logging out...' : 'Logout'}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* WELCOME SECTION */}

        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeEyebrow}>STUDENT DASHBOARD</Text>

          <Text style={styles.welcomeTitle}>
            {greeting},{'\n'}
            <Text style={styles.welcomeName}>
              {profile?.firstName || displayName}!
            </Text>
          </Text>

          <Text style={styles.welcomeSubtitle}>
            Let's make today productive and achieve your goals.
          </Text>

          <View style={styles.dateContainer}>
            <CalendarDays size={16} color={teal} />
            <Text style={styles.dateText}>{currentDate}</Text>
          </View>
        </View>

        {/* LEARNING OVERVIEW */}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>YOUR PERFORMANCE</Text>
            <Text style={styles.sectionTitle}>Learning Overview</Text>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => fetchDashboard(false)}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator size='small' color={teal} />
            ) : (
              <RefreshCw size={16} color={teal} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          {[
            {
              title: 'Total Subjects',
              value: String(subjectsCount).padStart(2, '0'),
              tag: 'Subjects',
              footer: `${stats.completedChapters || 0} / ${
                stats.totalChapters || 0
              } chapters completed`,
              icon: BookOpen,
              color: coral,
              background: `${coral}15`
            },
            {
              title: 'Total Study Hours',
              value: studyHours.toFixed(1),
              unit: 'hrs',
              tag: 'This Week',
              footer: 'Build your consistency',
              icon: Clock3,
              color: teal,
              background: `${teal}15`
            },
            {
              title: 'Completed Tasks',
              value: String(completedTasks),
              tag: 'Tasks',
              footer: `${stats.pendingTasks || 0} pending · ${
                stats.overdueTasks || 0
              } overdue`,
              icon: CheckCircle2,
              color: '#D99B42',
              background: '#D99B4218'
            },
            {
              title: 'Productivity Score',
              value: String(productivity),
              unit: '%',
              tag: 'Today',
              footer: 'Stay focused and improve',
              icon: TrendingUp,
              color: '#B66CB7',
              background: '#B66CB718'
            }
          ].map((item, index) => {
            const Icon = item.icon

            return (
              <View
                key={index}
                style={[styles.statCard, { borderTopColor: item.color }]}
              >
                <View style={styles.statTop}>
                  <View
                    style={[
                      styles.statIcon,
                      { backgroundColor: item.background }
                    ]}
                  >
                    <Icon size={20} color={item.color} />
                  </View>

                  <Text style={[styles.statTag, { color: item.color }]}>
                    {item.tag}
                  </Text>
                </View>

                <Text style={styles.statValue}>
                  {item.value}
                  {item.unit ? (
                    <Text style={styles.statUnit}> {item.unit}</Text>
                  ) : null}
                </Text>

                <Text style={styles.statTitle}>{item.title}</Text>

                <Text style={styles.statFooter} numberOfLines={2}>
                  {item.footer}
                </Text>
              </View>
            )
          })}
        </View>

        {/* TODAY'S SCHEDULE */}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>YOUR DAILY PLAN</Text>
            <Text style={styles.sectionTitle}>Today's Schedule</Text>
          </View>

          <View style={styles.countBadge}>
            <CalendarClock size={15} color={teal} />
            <Text style={styles.countBadgeText}>
              {todaySchedule.length}{' '}
              {todaySchedule.length === 1 ? 'Session' : 'Sessions'}
            </Text>
          </View>
        </View>

        {todaySchedule.length > 0 ? (
          <View style={styles.scheduleList}>
            {todaySchedule.map((item, index) =>
              renderScheduleCard(item, index)
            )}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <CalendarDays size={29} color={teal} />
            <Text style={styles.emptyTitle}>No schedule for today</Text>
            <Text style={styles.emptySubtitle}>
              Add a study session to organize your day.
            </Text>
            <TouchableOpacity
              style={styles.emptyAction}
              onPress={() => router.push('/(tabs)/schedule')}
            >
              <Text style={styles.emptyActionText}>Add Schedule</Text>
              <ArrowRight size={15} color={teal} />
            </TouchableOpacity>
          </View>
        )}

        {/* TODAY'S ROUTINE */}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>YOUR DAILY HABITS</Text>
            <Text style={styles.sectionTitle}>Today's Routine</Text>
          </View>

          <View style={styles.countBadge}>
            <CheckCircle2 size={15} color={teal} />
            <Text style={styles.countBadgeText}>
              {todayData.completedRoutines || 0}/{todayRoutines.length} Done
            </Text>
          </View>
        </View>

        {todayRoutines.length > 0 ? (
          <View style={styles.scheduleList}>
            {todayRoutines.map((item, index) =>
              renderScheduleCard(item, index, true)
            )}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <ListTodo size={29} color={teal} />
            <Text style={styles.emptyTitle}>No routine scheduled today</Text>
            <Text style={styles.emptySubtitle}>
              Your daily routines will appear here.
            </Text>
            <TouchableOpacity
              style={styles.emptyAction}
              onPress={() => router.push('/(tabs)/daily-routine')}
            >
              <Text style={styles.emptyActionText}>Add Routine</Text>
              <ArrowRight size={15} color={teal} />
            </TouchableOpacity>
          </View>
        )}

        {/* UPCOMING TASKS */}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>STAY ORGANIZED</Text>
            <Text style={styles.sectionTitle}>Upcoming Tasks</Text>
          </View>

          <View style={styles.countBadge}>
            <ClipboardList size={15} color={teal} />
            <Text style={styles.countBadgeText}>
              {upcomingTasks.length}{' '}
              {upcomingTasks.length === 1 ? 'Task' : 'Tasks'}
            </Text>
          </View>
        </View>

        {upcomingTasks.length > 0 ? (
          <View style={styles.tasksGrid}>
            {upcomingTasks.map((task, index) => {
              const priorityColor = getPriorityColor(task.priority)

              return (
                <TouchableOpacity
                  key={task._id || index}
                  style={styles.taskCard}
                  activeOpacity={0.8}
                  onPress={() => router.push('/(tabs)/tasks')}
                >
                  <View style={styles.taskTop}>
                    <View style={styles.taskIcon}>
                      <BookOpen size={20} color={coral} />
                    </View>

                    <View
                      style={[
                        styles.priorityBadge,
                        { backgroundColor: `${priorityColor}18` }
                      ]}
                    >
                      <Flag size={11} color={priorityColor} />
                      <Text
                        style={[styles.priorityText, { color: priorityColor }]}
                      >
                        {task.priority || 'Medium'} Priority
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.taskTitle} numberOfLines={2}>
                    {task.title}
                  </Text>

                  <Text style={styles.taskDescription} numberOfLines={2}>
                    {task.description ||
                      task.subject ||
                      'No description added.'}
                  </Text>

                  <View style={styles.taskFooter}>
                    <View style={styles.taskDueDate}>
                      <Clock3 size={13} color={colors.muted} />
                      <Text style={styles.taskDueText}>
                        Due: {formatDate(task.dueDate)}
                      </Text>
                    </View>

                    <ArrowUpRight size={17} color={teal} />
                  </View>

                  <Text style={styles.taskSubject}>
                    {task.subject || 'General'} · {task.status}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <CheckCircle2 size={29} color={teal} />
            <Text style={styles.emptyTitle}>You're all caught up!</Text>
            <Text style={styles.emptySubtitle}>
              No pending tasks. Enjoy your productive day.
            </Text>
          </View>
        )}

        {/* WEEKLY STUDY ANALYTICS */}

        <View style={styles.weeklyCard}>
          <View style={styles.weeklyHeader}>
            <View style={styles.weeklyHeaderInfo}>
              <Text style={styles.sectionEyebrow}>YOUR PERFORMANCE</Text>
              <Text style={styles.sectionTitle}>Weekly Study Analytics</Text>
              <Text style={styles.weeklyDescription}>
                Track your learning consistency throughout the week.
              </Text>
            </View>

            <View style={styles.weeklyTotal}>
              <Text style={styles.weeklyTotalLabel}>Total Study Time</Text>
              <Text style={styles.weeklyTotalValue}>
                {weeklyTotal.toFixed(1)} hrs
              </Text>
            </View>
          </View>

          {weeklyStudyData.length > 0 ? (
            <View style={styles.chart}>
              {weeklyStudyData.map((day, index) => {
                const maxHours = Math.max(
                  ...weeklyStudyData.map(item => Number(item.hours || 0)),
                  1
                )

                const hours = Number(day.hours || 0)
                const barHeight = Math.max(5, (hours / maxHours) * 112)

                const isToday = day.date === today

                return (
                  <View key={day.date || index} style={styles.chartColumn}>
                    <Text style={styles.chartValue}>{hours.toFixed(1)}</Text>

                    <View style={styles.chartBarArea}>
                      <View
                        style={[
                          styles.chartBar,
                          {
                            height: barHeight,
                            backgroundColor: coral,
                            opacity: isToday ? 1 : 0.72
                          }
                        ]}
                      />
                    </View>

                    <Text
                      style={[
                        styles.chartDay,
                        isToday && styles.chartDayActive
                      ]}
                    >
                      {day.day || '--'}
                    </Text>
                  </View>
                )
              })}
            </View>
          ) : (
            <View style={styles.chartEmpty}>
              <TrendingUp size={28} color={teal} />
              <Text style={styles.emptyTitle}>No study data available</Text>
              <Text style={styles.emptySubtitle}>
                Your weekly study chart will appear here.
              </Text>
            </View>
          )}

          <View style={styles.weeklyInsight}>
            <View style={styles.insightIcon}>
              <TrendingUp size={20} color={teal} />
            </View>

            <View style={styles.insightInfo}>
              <Text style={styles.insightTitle}>
                Most Productive Day: {mostProductiveDay.day}
              </Text>

              <Text style={styles.insightText}>
                {mostProductiveDay.hours > 0
                  ? `You studied for ${mostProductiveDay.hours.toFixed(
                      1
                    )} hours on your most productive day.`
                  : 'Start adding study sessions to track your progress.'}
              </Text>
            </View>
          </View>

          {/* LEARNING ANALYTICS BUTTON - RESTORED */}

          <TouchableOpacity
            style={styles.analyticsButton}
            activeOpacity={0.85}
            onPress={openAnalytics}
          >
            <View style={styles.analyticsButtonIcon}>
              <BarChart3 size={19} color='#FFFFFF' />
            </View>

            <View style={styles.analyticsButtonInfo}>
              <Text style={styles.analyticsButtonTitle}>
                Learning Analytics
              </Text>
              <Text style={styles.analyticsButtonSubtitle}>
                View detailed study performance and insights
              </Text>
            </View>

            <ArrowRight size={19} color={coral} />
          </TouchableOpacity>
        </View>

        {/* TODAY'S ACTIVITY SUMMARY */}

        <View style={styles.progressCard}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>YOUR DAILY PROGRESS</Text>
              <Text style={styles.sectionTitle}>Today's Activity Summary</Text>
            </View>
          </View>

          <View style={styles.progressStats}>
            <View style={styles.progressStat}>
              <Text style={styles.progressNumber}>
                {completedTodayActivities}
              </Text>
              <Text style={styles.progressLabel}>Completed</Text>
            </View>

            <View style={styles.progressDivider} />

            <View style={styles.progressStat}>
              <Text style={styles.progressNumber}>{totalTodayActivities}</Text>
              <Text style={styles.progressLabel}>Total Activities</Text>
            </View>

            <View style={styles.progressDivider} />

            <View style={styles.progressStat}>
              <Text style={[styles.progressNumber, { color: teal }]}>
                {todayCompletion}%
              </Text>
              <Text style={styles.progressLabel}>Completion</Text>
            </View>
          </View>

          <View style={styles.progressBarBackground}>
            <View
              style={[styles.progressBarFill, { width: `${todayCompletion}%` }]}
            />
          </View>
        </View>

        {/* FOOTER */}

        <View style={styles.motivationCard}>
          <View style={styles.motivationIcon}>
            <TrendingUp size={21} color={coral} />
          </View>

          <View style={styles.motivationInfo}>
            <Text style={styles.motivationTitle}>
              Keep building your consistency!
            </Text>
            <Text style={styles.motivationText}>
              Small efforts every day lead to remarkable results.
            </Text>
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  )
}

function createStyles (colors, isDark) {
  const bg = colors.background
  const card = colors.card
  const text = colors.text
  const muted = colors.muted
  const border = colors.border
  const soft = colors.soft

  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: bg
    },
    container: {
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: 30
    },
    centerContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 30,
      backgroundColor: bg
    },
    loadingTitle: {
      color: text,
      fontSize: 16,
      fontWeight: '800',
      marginTop: 15
    },
    loadingSubtitle: {
      color: muted,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 7,
      lineHeight: 18
    },
    errorTitle: {
      color: text,
      fontSize: 19,
      fontWeight: '800',
      marginTop: 15
    },
    errorMessage: {
      color: muted,
      fontSize: 13,
      textAlign: 'center',
      marginTop: 8,
      lineHeight: 20
    },
    retryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: coral,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 12,
      marginTop: 20
    },
    retryText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 13
    },

    // Header

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 28
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9
    },
    logo: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: coral,
      alignItems: 'center',
      justifyContent: 'center'
    },
    brandName: {
      fontSize: 19,
      fontWeight: '900'
    },
    brandSubtitle: {
      fontSize: 8,
      letterSpacing: 1,
      fontWeight: '800',
      color: muted,
      marginTop: 3
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7
    },
    headerButton: {
      width: 39,
      height: 39,
      borderRadius: 12,
      backgroundColor: card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: border
    },
    notificationBadge: {
      position: 'absolute',
      top: -5,
      right: -5,
      minWidth: 17,
      height: 17,
      borderRadius: 9,
      backgroundColor: coral,
      borderWidth: 1.5,
      borderColor: bg,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3
    },

    notificationBadgeText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '900',
      textAlign: 'center'
    },
    profileButton: {
      width: 39,
      height: 39,
      borderRadius: 12,
      backgroundColor: card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: border,
      overflow: 'hidden'
    },
    avatarFallback: {
      backgroundColor: teal,
      alignItems: 'center',
      justifyContent: 'center'
    },
    avatarInitials: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '900'
    },

    // Profile modal

    modalOverlay: {
      flex: 1,
      backgroundColor: '#00000065',
      alignItems: 'flex-end',
      paddingTop: 85,
      paddingRight: 15
    },
    profileDropdown: {
      width: 280,
      backgroundColor: card,
      borderRadius: 17,
      padding: 14,
      borderWidth: 1,
      borderColor: border,
      elevation: 10,
      shadowColor: '#000000',
      shadowOpacity: 0.15,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 5 }
    },
    dropdownHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 13
    },
    dropdownUserInfo: {
      flex: 1
    },
    dropdownName: {
      color: text,
      fontSize: 14,
      fontWeight: '800'
    },
    dropdownEmail: {
      color: muted,
      fontSize: 10,
      marginTop: 4
    },
    dropdownDivider: {
      height: 1,
      backgroundColor: border,
      marginVertical: 9
    },
    dropdownItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingVertical: 12
    },
    dropdownItemText: {
      flex: 1,
      color: text,
      fontSize: 13,
      fontWeight: '700'
    },

    // Welcome

    welcomeSection: {
      marginBottom: 29
    },
    welcomeEyebrow: {
      color: teal,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1.5,
      marginBottom: 9
    },
    welcomeTitle: {
      color: text,
      fontSize: 27,
      lineHeight: 35,
      fontWeight: '900'
    },
    welcomeName: {
      color: coral
    },
    welcomeSubtitle: {
      color: muted,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 8
    },
    dateContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 8,
      backgroundColor: `${teal}12`,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 10,
      marginTop: 15
    },
    dateText: {
      color: text,
      fontSize: 11,
      fontWeight: '700'
    },

    // Section headings

    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
      marginTop: 8
    },
    sectionEyebrow: {
      color: teal,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1.2,
      marginBottom: 5
    },
    sectionTitle: {
      color: text,
      fontSize: 18,
      fontWeight: '900'
    },
    refreshButton: {
      width: 36,
      height: 36,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${teal}13`,
      borderWidth: 1,
      borderColor: `${teal}25`
    },

    // Statistics

    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 11,
      marginBottom: 26
    },
    statCard: {
      width: '48%',
      flexGrow: 1,
      minHeight: 157,
      backgroundColor: card,
      borderRadius: 17,
      padding: 13,
      borderWidth: 1,
      borderColor: border,
      borderTopWidth: 3
    },
    statTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    statIcon: {
      width: 36,
      height: 36,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center'
    },
    statTag: {
      fontSize: 9,
      fontWeight: '800'
    },
    statValue: {
      color: text,
      fontSize: 25,
      fontWeight: '900',
      marginTop: 13
    },
    statUnit: {
      color: muted,
      fontSize: 13,
      fontWeight: '700'
    },
    statTitle: {
      color: text,
      fontSize: 11,
      fontWeight: '800',
      marginTop: 3
    },
    statFooter: {
      color: muted,
      fontSize: 9,
      lineHeight: 14,
      marginTop: 7
    },

    // Schedule and routine

    countBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: `${teal}13`,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 10
    },
    countBadgeText: {
      color: teal,
      fontSize: 10,
      fontWeight: '800'
    },
    scheduleList: {
      marginBottom: 22
    },
    scheduleCard: {
      flexDirection: 'row',
      backgroundColor: card,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: border,
      padding: 12,
      marginBottom: 10,
      minHeight: 95
    },
    scheduleTime: {
      width: 68,
      alignItems: 'flex-start',
      justifyContent: 'center',
      paddingRight: 5
    },
    scheduleStartTime: {
      color: text,
      fontSize: 11,
      fontWeight: '900'
    },
    scheduleEndTime: {
      color: muted,
      fontSize: 10,
      marginTop: 6
    },
    timelineContainer: {
      width: 17,
      alignItems: 'center',
      marginRight: 9
    },
    timelineDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      marginTop: 5,
      zIndex: 1
    },
    timelineLine: {
      position: 'absolute',
      top: 14,
      bottom: -12,
      width: 1,
      backgroundColor: border
    },
    scheduleDetails: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },
    scheduleIcon: {
      width: 39,
      height: 39,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center'
    },
    scheduleInfo: {
      flex: 1
    },
    scheduleTitle: {
      color: text,
      fontSize: 12,
      fontWeight: '800'
    },
    scheduleSubtitle: {
      color: muted,
      fontSize: 10,
      marginTop: 4
    },
    scheduleMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 9,
      marginTop: 8
    },
    durationInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4
    },
    durationText: {
      color: muted,
      fontSize: 9
    },
    statusBadge: {
      paddingHorizontal: 7,
      paddingVertical: 4,
      borderRadius: 6
    },
    statusText: {
      fontSize: 8,
      fontWeight: '900'
    },

    // Empty state

    emptyCard: {
      backgroundColor: card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: border,
      padding: 23,
      alignItems: 'center',
      marginBottom: 23
    },
    emptyTitle: {
      color: text,
      fontSize: 13,
      fontWeight: '800',
      marginTop: 10
    },
    emptySubtitle: {
      color: muted,
      fontSize: 11,
      textAlign: 'center',
      lineHeight: 17,
      marginTop: 5
    },
    emptyAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 13,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 9,
      backgroundColor: `${teal}13`
    },
    emptyActionText: {
      color: teal,
      fontSize: 11,
      fontWeight: '800'
    },

    // Upcoming tasks

    tasksGrid: {
      gap: 11,
      marginBottom: 25
    },
    taskCard: {
      backgroundColor: card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: border,
      padding: 15
    },
    taskTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 13
    },
    taskIcon: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: `${coral}16`,
      alignItems: 'center',
      justifyContent: 'center'
    },
    priorityBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 8
    },
    priorityText: {
      fontSize: 9,
      fontWeight: '900'
    },
    taskTitle: {
      color: text,
      fontSize: 14,
      fontWeight: '900'
    },
    taskDescription: {
      color: muted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 6
    },
    taskFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 15,
      paddingTop: 11,
      borderTopWidth: 1,
      borderTopColor: border
    },
    taskDueDate: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6
    },
    taskDueText: {
      color: muted,
      fontSize: 10,
      fontWeight: '600'
    },
    taskSubject: {
      color: teal,
      fontSize: 10,
      fontWeight: '700',
      marginTop: 9
    },

    // Weekly analytics

    weeklyCard: {
      backgroundColor: card,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: border,
      padding: 15,
      marginTop: 2,
      marginBottom: 22
    },
    weeklyHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8
    },
    weeklyHeaderInfo: {
      flex: 1
    },
    weeklyDescription: {
      color: muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 6
    },
    weeklyTotal: {
      alignItems: 'flex-end',
      paddingTop: 4
    },
    weeklyTotalLabel: {
      color: muted,
      fontSize: 9,
      fontWeight: '700'
    },
    weeklyTotalValue: {
      color: coral,
      fontSize: 17,
      fontWeight: '900',
      marginTop: 5
    },
    chart: {
      height: 165,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      marginTop: 18,
      paddingHorizontal: 2
    },
    chartColumn: {
      flex: 1,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'flex-end'
    },
    chartValue: {
      color: muted,
      fontSize: 9,
      fontWeight: '700',
      marginBottom: 6
    },
    chartBarArea: {
      height: 112,
      width: '55%',
      justifyContent: 'flex-end',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: border
    },
    chartBar: {
      width: '100%',
      minHeight: 5,
      borderTopLeftRadius: 7,
      borderTopRightRadius: 7
    },
    chartDay: {
      color: muted,
      fontSize: 10,
      fontWeight: '700',
      marginTop: 8
    },
    chartDayActive: {
      color: coral,
      fontWeight: '900'
    },
    chartEmpty: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 30
    },
    weeklyInsight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      backgroundColor: `${teal}10`,
      borderRadius: 12,
      padding: 12,
      marginTop: 18
    },
    insightIcon: {
      width: 37,
      height: 37,
      borderRadius: 11,
      backgroundColor: `${teal}18`,
      alignItems: 'center',
      justifyContent: 'center'
    },
    insightInfo: {
      flex: 1
    },
    insightTitle: {
      color: text,
      fontSize: 11,
      fontWeight: '900'
    },
    insightText: {
      color: muted,
      fontSize: 10,
      lineHeight: 15,
      marginTop: 4
    },

    // Learning Analytics shortcut

    analyticsButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: `${coral}10`,
      borderWidth: 1,
      borderColor: `${coral}35`,
      borderRadius: 13,
      padding: 12,
      marginTop: 17,
      gap: 11
    },
    analyticsButtonIcon: {
      width: 39,
      height: 39,
      borderRadius: 11,
      backgroundColor: coral,
      alignItems: 'center',
      justifyContent: 'center'
    },
    analyticsButtonInfo: {
      flex: 1
    },
    analyticsButtonTitle: {
      color: text,
      fontSize: 12,
      fontWeight: '900'
    },
    analyticsButtonSubtitle: {
      color: muted,
      fontSize: 9,
      lineHeight: 14,
      marginTop: 4
    },

    // Today's progress

    progressCard: {
      backgroundColor: card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: border,
      padding: 15,
      marginBottom: 17
    },
    progressStats: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      marginTop: 12,
      marginBottom: 17
    },
    progressStat: {
      flex: 1,
      alignItems: 'center'
    },
    progressNumber: {
      color: coral,
      fontSize: 23,
      fontWeight: '900'
    },
    progressLabel: {
      color: muted,
      fontSize: 9,
      fontWeight: '700',
      marginTop: 5,
      textAlign: 'center'
    },
    progressDivider: {
      width: 1,
      height: 35,
      backgroundColor: border
    },
    progressBarBackground: {
      height: 7,
      backgroundColor: soft,
      borderRadius: 10,
      overflow: 'hidden'
    },
    progressBarFill: {
      height: '100%',
      backgroundColor: teal,
      borderRadius: 10
    },

    // Motivation

    motivationCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: border,
      padding: 14
    },
    motivationIcon: {
      width: 41,
      height: 41,
      borderRadius: 12,
      backgroundColor: `${coral}16`,
      alignItems: 'center',
      justifyContent: 'center'
    },
    motivationInfo: {
      flex: 1
    },
    motivationTitle: {
      color: text,
      fontSize: 12,
      fontWeight: '900'
    },
    motivationText: {
      color: muted,
      fontSize: 10,
      lineHeight: 15,
      marginTop: 4
    },
    bottomSpace: {
      height: 20
    }
  })
}
