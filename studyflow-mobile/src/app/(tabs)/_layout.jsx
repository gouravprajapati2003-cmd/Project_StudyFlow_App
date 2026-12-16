import { Tabs } from 'expo-router'
import { useAppTheme } from '../../context/ThemeContext'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  Home,
  CalendarDays,
  Sun,
  BookOpen,
  CheckSquare
} from 'lucide-react-native'

const tabIcons = {
  index: Home,
  schedule: CalendarDays,
  'daily-routine': Sun,
  subjects: BookOpen,
  tasks: CheckSquare
}

export default function TabLayout () {
  const { isDark } = useAppTheme()
  const insets = useSafeAreaInsets()

  const background = isDark ? '#261F1C' : '#FFFFFF'
  const border = isDark ? '#40332E' : '#F0E2DB'
  const muted = isDark ? '#B9AAA4' : '#81736D'

  return (
    <Tabs
      screenOptions={({ route }) => {
        const Icon = tabIcons[route.name] || Home

        return {
          headerShown: false,
          tabBarActiveTintColor: '#E97860',
          tabBarInactiveTintColor: muted,

          tabBarStyle: {
            backgroundColor: background,
            borderTopColor: border,
            height: 68 + insets.bottom,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 8)
          },

          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '700'
          },

          tabBarIcon: ({ color, size }) => (
            <Icon size={size} color={color} strokeWidth={2.3} />
          )
        }
      }}
    >
      <Tabs.Screen name='index' options={{ title: 'Overview' }} />
      <Tabs.Screen name='schedule' options={{ title: 'My Schedule' }} />
      <Tabs.Screen name='daily-routine' options={{ title: 'Daily Routine' }} />
      <Tabs.Screen name='subjects' options={{ title: 'Subjects' }} />
      <Tabs.Screen name='tasks' options={{ title: 'My Tasks' }} />

      <Tabs.Screen name='notifications' options={{ href: null }} />
      <Tabs.Screen name='settings' options={{ href: null }} />
      <Tabs.Screen name='analytics' options={{ href: null }} />
      <Tabs.Screen name='profile' options={{ href: null }} />
    </Tabs>
  )
}
