import { createContext, useContext, useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import API from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider ({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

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
  }

  // Explicit logout.
  const logout = async () => {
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
