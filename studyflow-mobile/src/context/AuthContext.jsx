import { createContext, useContext, useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import API from '../services/api'
import {
  registerDeviceForPushNotifications,
  unregisterDeviceForPushNotifications
} from '../services/pushNotificationService'

const AuthContext = createContext(null)

export function AuthProvider ({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  // Register device for push notifications.
  const registerPushNotifications = async () => {
    try {
      await registerDeviceForPushNotifications()
    } catch (error) {
      console.log('Push registration skipped:', error.message)
    }
  }

  // Restore and validate saved login session.
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedToken = await SecureStore.getItemAsync('studyflow_token')

        if (!savedToken) {
          setUser(null)
          setToken(null)
          return
        }

        const response = await API.get('/auth/me')

        const userData = response.data?.user || response.data?.data?.user

        if (userData) {
          setToken(savedToken)
          setUser(userData)

          registerPushNotifications()
        } else {
          await SecureStore.deleteItemAsync('studyflow_token')
          setToken(null)
          setUser(null)
        }
      } catch (error) {
        await SecureStore.deleteItemAsync('studyflow_token')
        setToken(null)
        setUser(null)
      } finally {
        setIsAuthLoading(false)
      }
    }

    restoreSession()
  }, [])

  // Save a successful login or registration session.
  const saveSession = async (authToken, userData) => {
    await SecureStore.setItemAsync('studyflow_token', authToken)

    setToken(authToken)
    setUser(userData)

    registerPushNotifications()
  }

  // Explicit logout.
  const logout = async () => {
    try {
      const pushToken = await SecureStore.getItemAsync('studyflow_push_token')

      if (pushToken) {
        await unregisterDeviceForPushNotifications(pushToken)
      }
    } catch (error) {
      console.log('Push token removal skipped:', error.message)
    }

    await SecureStore.deleteItemAsync('studyflow_push_token')
    await SecureStore.deleteItemAsync('studyflow_token')

    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isAuthLoading,
        saveSession,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth () {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
