import { createContext, useContext, useEffect, useState } from 'react'
import API from '../services/api'

const AuthContext = createContext()

// Prevent duplicate /auth/me requests during React StrictMode checks
let authVerificationPromise = null

const clearAuthData = () => {
  localStorage.removeItem('userToken')
  localStorage.removeItem('userName')
  localStorage.removeItem('userEmail')
  localStorage.removeItem('userData')
  localStorage.removeItem('isLoggedIn')
}

const verifyAuth = () => {
  if (!authVerificationPromise) {
    authVerificationPromise = API.get('/auth/me').finally(() => {
      authVerificationPromise = null
    })
  }

  return authVerificationPromise
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('userData')
      return savedUser ? JSON.parse(savedUser) : null
    } catch {
      return null
    }
  })

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const verifyUser = async () => {
      const token = localStorage.getItem('userToken')

      if (!token) {
        if (mounted) {
          setUser(null)
          setLoading(false)
        }
        return
      }

      try {
        const response = await verifyAuth()
        const userData = response.data.user

        if (!mounted) return

        setUser(userData)

        localStorage.setItem('userData', JSON.stringify(userData))
        localStorage.setItem(
          'userName',
          `${userData.firstName} ${userData.lastName || ''}`.trim()
        )
        localStorage.setItem('userEmail', userData.email)
      } catch (error) {
        const status = error.response?.status

        console.error(
          'Authentication verification failed:',
          status || error.message
        )

        // Clear credentials only when the server confirms
        // that the authentication token is invalid.
        if (status === 401) {
          clearAuthData()

          if (mounted) {
            setUser(null)
          }
        }

        // For 429, 500, network errors etc.,
        // preserve the existing login session.
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    verifyUser()

    return () => {
      mounted = false
    }
  }, [])

  const logout = () => {
    clearAuthData()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
