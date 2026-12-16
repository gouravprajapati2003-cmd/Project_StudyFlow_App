import { useMemo, useState } from 'react'
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAppTheme } from '../../context/ThemeContext'
import { useAppData } from '../../context/AppDataContext'
import {
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  Clock,
  Trash2,
  Target,
  CalendarDays,
  Info,
  Circle
} from 'lucide-react-native'

const coral = '#E97860'
const teal = '#168F83'

export default function NotificationsScreen () {
  const { isDark, colors } = useAppTheme()

  const {
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
    isDataLoaded
  } = useAppData()

  const [filter, setFilter] = useState('All')

  const themeColors = {
    background: colors.background,
    card: colors.card,
    text: colors.text,
    muted: colors.muted,
    border: colors.border,
    soft: colors.soft,
    unread: isDark ? '#33231F' : '#FFF3EF'
  }

  const unreadCount = notifications.filter(item => !item.read).length

  const filteredNotifications = useMemo(() => {
    if (filter === 'Unread') {
      return notifications.filter(item => !item.read)
    }

    if (filter === 'Read') {
      return notifications.filter(item => item.read)
    }

    return notifications
  }, [notifications, filter])

  const handleClearAll = () => {
    Alert.alert(
      'Clear all notifications',
      'Are you sure you want to delete all notifications?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: clearAllNotifications
        }
      ]
    )
  }

  const getIcon = type => {
    switch (type) {
      case 'book':
        return <BookOpen size={21} color={coral} />

      case 'target':
        return <Target size={21} color={teal} />

      case 'calendar':
        return <CalendarDays size={21} color={coral} />

      default:
        return <Info size={21} color={teal} />
    }
  }

  const filters = ['All', 'Unread', 'Read']

  if (!isDataLoaded) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: themeColors.background }]}
        edges={['top']}
      >
        <View style={styles.loadingContainer}>
          <Text style={[styles.emptyText, { color: themeColors.muted }]}>
            Loading notifications...
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: themeColors.background }]}
      edges={['top']}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.heading, { color: themeColors.text }]}>
              Notifications
            </Text>

            <Text style={[styles.subtitle, { color: themeColors.muted }]}>
              Stay updated with your study journey
            </Text>
          </View>

          <View style={[styles.bellBox, { backgroundColor: themeColors.soft }]}>
            <Bell size={25} color={coral} />

            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border
              }
            ]}
          >
            <Text style={[styles.summaryNumber, { color: coral }]}>
              {notifications.length}
            </Text>

            <Text style={[styles.summaryLabel, { color: themeColors.muted }]}>
              Total
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border
              }
            ]}
          >
            <Text style={[styles.summaryNumber, { color: teal }]}>
              {unreadCount}
            </Text>

            <Text style={[styles.summaryLabel, { color: themeColors.muted }]}>
              Unread
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: themeColors.card,
                borderColor: themeColors.border
              }
            ]}
          >
            <Text style={[styles.summaryNumber, { color: themeColors.text }]}>
              {notifications.length - unreadCount}
            </Text>

            <Text style={[styles.summaryLabel, { color: themeColors.muted }]}>
              Read
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.markButton}
            onPress={markAllNotificationsAsRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck
              size={17}
              color={unreadCount === 0 ? themeColors.muted : teal}
            />

            <Text
              style={[
                styles.markButtonText,
                { color: unreadCount === 0 ? themeColors.muted : teal }
              ]}
            >
              Mark all as read
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearAll}
            disabled={notifications.length === 0}
          >
            <Trash2
              size={16}
              color={notifications.length === 0 ? themeColors.muted : coral}
            />

            <Text
              style={[
                styles.clearButtonText,
                {
                  color: notifications.length === 0 ? themeColors.muted : coral
                }
              ]}
            >
              Clear all
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {filters.map(item => {
            const active = filter === item

            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                style={[
                  styles.filterButton,
                  {
                    backgroundColor: active ? coral : themeColors.card,
                    borderColor: active ? coral : themeColors.border
                  }
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : themeColors.muted }
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.notificationList}
        >
          {filteredNotifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: themeColors.soft }
                ]}
              >
                <Bell size={34} color={coral} />
              </View>

              <Text style={[styles.emptyTitle, { color: themeColors.text }]}>
                {notifications.length === 0
                  ? 'No notifications'
                  : `No ${filter.toLowerCase()} notifications`}
              </Text>

              <Text style={[styles.emptyText, { color: themeColors.muted }]}>
                {notifications.length === 0
                  ? 'You are all caught up!'
                  : 'You have no notifications in this category.'}
              </Text>
            </View>
          ) : (
            filteredNotifications.map(item => (
              <View
                key={item.id}
                style={[
                  styles.notificationCard,
                  {
                    backgroundColor: item.read
                      ? themeColors.card
                      : themeColors.unread,
                    borderColor: themeColors.border
                  }
                ]}
              >
                <View style={styles.notificationTop}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: themeColors.soft }
                    ]}
                  >
                    {getIcon(item.icon)}
                  </View>

                  <View style={styles.notificationContent}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[
                          styles.notificationTitle,
                          { color: themeColors.text }
                        ]}
                      >
                        {item.title}
                      </Text>

                      {!item.read && (
                        <Circle size={9} fill={coral} color={coral} />
                      )}
                    </View>

                    <Text
                      style={[
                        styles.notificationMessage,
                        { color: themeColors.muted }
                      ]}
                    >
                      {item.message}
                    </Text>

                    <View style={styles.metaRow}>
                      <Text style={[styles.category, { color: teal }]}>
                        {item.category}
                      </Text>

                      <View style={styles.timeRow}>
                        <Clock size={12} color={themeColors.muted} />

                        <Text
                          style={[
                            styles.timeText,
                            { color: themeColors.muted }
                          ]}
                        >
                          {item.time}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View
                  style={[
                    styles.cardActions,
                    { borderTopColor: themeColors.border }
                  ]}
                >
                  {!item.read ? (
                    <TouchableOpacity
                      style={styles.cardAction}
                      onPress={() => markNotificationAsRead(item.id)}
                    >
                      <Check size={15} color={teal} />

                      <Text style={[styles.cardActionText, { color: teal }]}>
                        Mark as read
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.cardAction}>
                      <CheckCheck size={15} color={themeColors.muted} />

                      <Text
                        style={[
                          styles.cardActionText,
                          { color: themeColors.muted }
                        ]}
                      >
                        Read
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.cardAction}
                    onPress={() => deleteNotification(item.id)}
                  >
                    <Trash2 size={15} color={coral} />

                    <Text style={[styles.cardActionText, { color: coral }]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          <View style={styles.bottomSpace} />
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 12
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22
  },
  heading: {
    fontSize: 25,
    fontWeight: '900'
  },
  subtitle: {
    fontSize: 12,
    marginTop: 5
  },
  bellBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center'
  },
  badge: {
    position: 'absolute',
    right: -3,
    top: -4,
    backgroundColor: coral,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF'
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900'
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18
  },
  summaryCard: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center'
  },
  summaryNumber: {
    fontSize: 23,
    fontWeight: '900'
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  markButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8
  },
  markButtonText: {
    fontSize: 12,
    fontWeight: '800'
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8
  },
  clearButtonText: {
    fontSize: 12,
    fontWeight: '800'
  },
  filterRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 16
  },
  filterButton: {
    paddingHorizontal: 21,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1
  },
  filterText: {
    fontSize: 12,
    fontWeight: '800'
  },
  notificationList: {
    paddingBottom: 20
  },
  notificationCard: {
    borderWidth: 1,
    borderRadius: 17,
    padding: 14,
    marginBottom: 12
  },
  notificationTop: {
    flexDirection: 'row',
    gap: 12
  },
  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },
  notificationContent: {
    flex: 1
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1
  },
  notificationMessage: {
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 11,
    flexWrap: 'wrap',
    gap: 8
  },
  category: {
    fontSize: 10,
    fontWeight: '900'
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  timeText: {
    fontSize: 10
  },
  cardActions: {
    borderTopWidth: 1,
    marginTop: 13,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  cardActionText: {
    fontSize: 11,
    fontWeight: '800'
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 65,
    paddingHorizontal: 25
  },
  emptyIcon: {
    width: 75,
    height: 75,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900'
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19
  },
  bottomSpace: {
    height: 25
  }
})
