import { useEffect, useState } from 'react'
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import {
  ArrowLeft,
  Moon,
  Sun,
  Monitor,
  Bell,
  BellRing,
  Clock,
  Shield,
  ChevronRight,
  Info
} from 'lucide-react-native'

import { useAppTheme } from '../../context/ThemeContext'

const SETTINGS_STORAGE_KEY = '@studyflow_settings'

const defaultSettings = {
  pushNotifications: true,
  taskReminders: true,
  studyReminders: true,
  dailySummary: false
}

export default function SettingsScreen () {
  const router = useRouter()
  const { mode, setTheme, colors } = useAppTheme()

  const [preferences, setPreferences] = useState(defaultSettings)
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false)

  const { pushNotifications, taskReminders, studyReminders, dailySummary } =
    preferences

  // Load saved preferences
  useEffect(() => {
    let mounted = true

    const loadSettings = async () => {
      try {
        const savedSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY)

        if (savedSettings && mounted) {
          const parsed = JSON.parse(savedSettings)

          setPreferences({
            ...defaultSettings,
            ...parsed
          })
        }
      } catch (error) {
        console.log('StudyFlow settings loading error:', error)
      } finally {
        if (mounted) {
          setIsSettingsLoaded(true)
        }
      }
    }

    loadSettings()

    return () => {
      mounted = false
    }
  }, [])

  // Save preferences whenever they change
  useEffect(() => {
    if (!isSettingsLoaded) return

    const saveSettings = async () => {
      try {
        await AsyncStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify(preferences)
        )
      } catch (error) {
        console.log('StudyFlow settings saving error:', error)
      }
    }

    saveSettings()
  }, [preferences, isSettingsLoaded])

  const updatePreference = (key, value) => {
    setPreferences(previous => {
      const updated = {
        ...previous,
        [key]: value
      }

      if (key === 'pushNotifications' && !value) {
        updated.taskReminders = false
        updated.studyReminders = false
        updated.dailySummary = false
      }

      return updated
    })
  }

  const themeOptions = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor }
  ]

  const SettingRow = ({
    icon: Icon,
    title,
    subtitle,
    value,
    onValueChange,
    disabled = false
  }) => (
    <View style={styles.settingRow}>
      <View style={styles.settingLeft}>
        <View style={[styles.settingIcon, { backgroundColor: colors.soft }]}>
          <Icon size={19} color={colors.coral} />
        </View>

        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, { color: colors.text }]}>
            {title}
          </Text>

          <Text style={[styles.settingSubtitle, { color: colors.muted }]}>
            {subtitle}
          </Text>
        </View>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled || !isSettingsLoaded}
        trackColor={{ false: colors.border, true: colors.teal }}
        thumbColor='#FFFFFF'
      />
    </View>
  )

  const openInfo = (title, message) => {
    Alert.alert(title, message)
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.card }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={21} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Settings
          </Text>

          <Text style={[styles.headerSubtitle, { color: colors.muted }]}>
            Customize your StudyFlow experience
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Appearance */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          APPEARANCE
        </Text>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeading}>
            <View
              style={[styles.settingIcon, { backgroundColor: colors.soft }]}
            >
              <Moon size={19} color={colors.coral} />
            </View>

            <View>
              <Text style={[styles.settingTitle, { color: colors.text }]}>
                App Theme
              </Text>

              <Text style={[styles.settingSubtitle, { color: colors.muted }]}>
                Choose your preferred appearance
              </Text>
            </View>
          </View>

          <View style={styles.themeOptions}>
            {themeOptions.map(option => {
              const Icon = option.icon
              const selected = mode === option.id

              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => setTheme(option.id)}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: selected
                        ? colors.soft
                        : colors.background,
                      borderColor: selected ? colors.coral : colors.border
                    }
                  ]}
                >
                  <Icon
                    size={20}
                    color={selected ? colors.coral : colors.muted}
                  />

                  <Text
                    style={[
                      styles.themeLabel,
                      { color: selected ? colors.coral : colors.text }
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        {/* Notifications */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          NOTIFICATIONS
        </Text>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <SettingRow
            icon={Bell}
            title='Push Notifications'
            subtitle='Enable app notifications'
            value={pushNotifications}
            onValueChange={value =>
              updatePreference('pushNotifications', value)
            }
          />

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <SettingRow
            icon={BellRing}
            title='Task Reminders'
            subtitle='Get reminded about pending tasks'
            value={pushNotifications && taskReminders}
            disabled={!pushNotifications}
            onValueChange={value => updatePreference('taskReminders', value)}
          />

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <SettingRow
            icon={Clock}
            title='Study Reminders'
            subtitle='Stay consistent with your study plan'
            value={pushNotifications && studyReminders}
            disabled={!pushNotifications}
            onValueChange={value => updatePreference('studyReminders', value)}
          />

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <SettingRow
            icon={Bell}
            title='Daily Summary'
            subtitle='Receive your daily progress summary'
            value={pushNotifications && dailySummary}
            disabled={!pushNotifications}
            onValueChange={value => updatePreference('dailySummary', value)}
          />
        </View>

        {/* Privacy */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          PRIVACY & SECURITY
        </Text>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <TouchableOpacity
            style={styles.linkRow}
            onPress={() =>
              openInfo(
                'Privacy',
                'Your StudyFlow privacy settings will be available here.'
              )
            }
          >
            <View style={styles.settingLeft}>
              <View
                style={[styles.settingIcon, { backgroundColor: colors.soft }]}
              >
                <Shield size={19} color={colors.coral} />
              </View>

              <Text style={[styles.settingTitle, { color: colors.text }]}>
                Privacy Information
              </Text>
            </View>

            <ChevronRight size={19} color={colors.muted} />
          </TouchableOpacity>
        </View>

        {/* About */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>ABOUT</Text>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <TouchableOpacity
            style={styles.linkRow}
            onPress={() =>
              openInfo(
                'About StudyFlow',
                'StudyFlow helps students organize schedules, manage tasks, build routines and track study progress.'
              )
            }
          >
            <View style={styles.settingLeft}>
              <View
                style={[styles.settingIcon, { backgroundColor: colors.soft }]}
              >
                <Info size={19} color={colors.coral} />
              </View>

              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  About StudyFlow
                </Text>

                <Text style={[styles.settingSubtitle, { color: colors.muted }]}>
                  Version 1.0.0
                </Text>
              </View>
            </View>

            <ChevronRight size={19} color={colors.muted} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.footer, { color: colors.muted }]}>
          Made for focused learning ❤️
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    gap: 14
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerText: {
    flex: 1
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: '800'
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 3
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 35
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginTop: 18,
    marginBottom: 11
  },
  card: {
    borderRadius: 19,
    paddingHorizontal: 15,
    paddingVertical: 15,
    marginBottom: 5
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 17
  },
  settingIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },
  settingRow: {
    minHeight: 67,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 7
  },
  settingLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  settingText: {
    flex: 1
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '700'
  },
  settingSubtitle: {
    fontSize: 11,
    marginTop: 4
  },
  themeOptions: {
    flexDirection: 'row',
    gap: 9
  },
  themeOption: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: 'center',
    gap: 7
  },
  themeLabel: {
    fontSize: 12,
    fontWeight: '700'
  },
  separator: {
    height: 1,
    marginVertical: 5
  },
  linkRow: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  footer: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 25
  }
})
