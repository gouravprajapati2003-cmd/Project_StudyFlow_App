import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as RouterThemeProvider
} from 'expo-router'

import * as SplashScreen from 'expo-splash-screen'
import { ActivityIndicator, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'

import { ThemeProvider, useAppTheme } from '../context/ThemeContext'
import { AppDataProvider } from '../context/AppDataContext'
import { AuthProvider, useAuth } from '../context/AuthContext'
import AnimatedSplashOverlay from '../components/AnimatedSplashOverlay'

// Keep native splash visible until our custom splash is ready.
SplashScreen.preventAutoHideAsync().catch(() => {})

function AppNavigator () {
  const { isDark } = useAppTheme()
  const { isAuthenticated, isAuthLoading } = useAuth()

  if (isAuthLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? '#171311' : '#FFF9F6',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <ActivityIndicator size='large' color='#E97860' />
      </View>
    )
  }

  return (
    <RouterThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: {
            backgroundColor: isDark ? '#171311' : '#FFF9F6'
          }
        }}
      >
        <Stack.Protected guard={!isAuthenticated}>
          <Stack.Screen name='index' />
          <Stack.Screen name='login' />
          <Stack.Screen name='register' />
          <Stack.Screen name='forgot-password' />
          <Stack.Screen name='explore' />
        </Stack.Protected>

        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name='(tabs)' />
        </Stack.Protected>
      </Stack>
    </RouterThemeProvider>
  )
}

function RootContent () {
  const { isAuthLoading } = useAuth()

  return (
    <View style={{ flex: 1 }}>
      <AppNavigator />

      <AnimatedSplashOverlay isReady={!isAuthLoading} />
    </View>
  )
}

export default function RootLayout () {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppDataProvider>
          <RootContent />
        </AppDataProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
