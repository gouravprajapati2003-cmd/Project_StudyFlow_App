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

      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  )
}

function App () {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
