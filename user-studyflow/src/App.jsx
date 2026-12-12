import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation
} from 'react-router-dom'

import { useEffect, useState } from 'react'

import { AuthProvider, useAuth } from './context/AuthContext'

import Navbar from './components/layout/Navbar'
import HeroSection from './components/layout/HeroSection'
import FeaturesSection from './components/layout/FeaturesSection'
import AboutSection from './components/layout/AboutSection'
import HowItWorks from './components/layout/HowItWorks'
import TestimonialsSection from './components/layout/TestimonialsSection'
import ContactSection from './components/layout/ContactSection'
import Footer from './components/layout/Footer'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'

import Dashboard from './pages/dashboard/Dashboard'
import Profile from './pages/profile/Profile'
import Subjects from './pages/subjects/Subjects'
import Tasks from './pages/tasks/Tasks'
import Schedule from './pages/timetable/Schedule'
import DailyRoutine from './pages/routine/DailyRoutine'
import Analytics from './pages/analytics/Analytics'
import Settings from './pages/settings/Settings'
import Notifications from './pages/notifications/Notifications'

import ScrollToTop from './components/common/ScrollToTop'
import NetworkStatus from './components/common/NetworkStatus'
import SplashScreen from './components/common/SplashScreen'

// Home Page
const HomePage = () => {
  return (
    <>
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <AboutSection />
      <HowItWorks />
      <TestimonialsSection />
      <ContactSection />
      <Footer />
    </>
  )
}

// Protected Routes
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return null
  }

  return user ? children : <Navigate to='/login' replace />
}

// Public Routes
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return null
  }

  return user ? <Navigate to='/dashboard' replace /> : children
}

// Application Routes
const AppRoutes = () => {
  return (
    <Routes>
      <Route path='/' element={<HomePage />} />

      <Route
        path='/login'
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        path='/register'
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      <Route
        path='/forgot-password'
        element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        }
      />

      <Route
        path='/dashboard'
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/profile'
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/subjects'
        element={
          <ProtectedRoute>
            <Subjects />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/tasks'
        element={
          <ProtectedRoute>
            <Tasks />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/schedule'
        element={
          <ProtectedRoute>
            <Schedule />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/routine'
        element={
          <ProtectedRoute>
            <DailyRoutine />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/analytics'
        element={
          <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/settings'
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard/notifications'
        element={
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        }
      />

      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  )
}

// Splash Screen Controller
const AppContent = () => {
  const { loading } = useAuth()
  const location = useLocation()

  const [splashComplete, setSplashComplete] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashComplete(true)
    }, 1200)

    return () => clearTimeout(timer)
  }, [])

  // Splash screen only on fresh app opening at Home route
  const isHomePage = location.pathname === '/'

  if (isHomePage && (loading || !splashComplete)) {
    return <SplashScreen />
  }

  return <AppRoutes />
}

// Main App
function App () {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <NetworkStatus />

      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
