import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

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

// Home Page
const HomePage = () => {
  return (
    <div className='app-container'>
      <Navbar />

      <main>
        <div id='home'>
          <HeroSection />
          <FeaturesSection />
          <AboutSection />
          <HowItWorks />
          <TestimonialsSection />
          <ContactSection />
        </div>
      </main>

      <Footer />
    </div>
  )
}

// Protected Route
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className='text-center py-5'>Verifying account...</div>
  }

  if (!user) {
    return <Navigate to='/login' replace />
  }

  return children
}

// Public Route
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className='text-center py-5'>Loading...</div>
  }

  if (user) {
    return <Navigate to='/dashboard' replace />
  }

  return children
}

function AppRoutes () {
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

function App () {
  return (
    <BrowserRouter>
    <ScrollToTop />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
