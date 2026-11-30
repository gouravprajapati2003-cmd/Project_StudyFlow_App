import { createContext, useContext, useEffect, useState } from 'react'
import API from '../services/api'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('userData')
    return savedUser ? JSON.parse(savedUser) : null
  })

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem('userToken')

      if (!token) {
        setUser(null)
        setLoading(false)
        return
      }

      try {
        const response = await API.get('/auth/me')

        const userData = response.data.user

        setUser(userData)
        localStorage.setItem('userData', JSON.stringify(userData))
        localStorage.setItem(
          'userName',
          `${userData.firstName} ${userData.lastName || ''}`.trim()
        )
        localStorage.setItem('userEmail', userData.email)
      } catch (error) {
        localStorage.removeItem('userToken')
        localStorage.removeItem('userName')
        localStorage.removeItem('userEmail')
        localStorage.removeItem('userData')
        localStorage.removeItem('isLoggedIn')

        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    verifyUser()
  }, [])

  const logout = () => {
    localStorage.removeItem('userToken')
    localStorage.removeItem('userName')
    localStorage.removeItem('userEmail')
    localStorage.removeItem('userData')
    localStorage.removeItem('isLoggedIn')

    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
