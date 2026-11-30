import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'

import {
  GraduationCap,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Target,
  X,
  AlertCircle,
  ShieldCheck,
  Sparkles
} from 'lucide-react'

import API from '../../services/api'
import '../../styles/Login.css'

const Login = () => {
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const { activeTheme } = useTheme()

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const [notice, setNotice] = useState({
    open: false,
    title: '',
    message: ''
  })

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const showModal = (title, message) => {
    setNotice({
      open: true,
      title,
      message
    })
  }

  const closeModal = () => {
    setNotice(prev => ({
      ...prev,
      open: false
    }))
  }

  const handleChange = e => {
    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async e => {
    e.preventDefault()

    try {
      setLoading(true)

      const response = await API.post('/auth/login', formData)

      const { token, user } = response.data

      if (!token || !user) {
        throw new Error('Invalid login response from server.')
      }

      localStorage.setItem('userToken', token)

      localStorage.setItem(
        'userName',
        `${user.firstName} ${user.lastName || ''}`.trim()
      )

      localStorage.setItem('userEmail', user.email)
      localStorage.setItem('isLoggedIn', 'true')
      localStorage.setItem('userData', JSON.stringify(user))

      setUser(user)

      navigate('/dashboard', {
        replace: true
      })
    } catch (err) {
      showModal(
        'Login Failed',
        err.response?.data?.message ||
          err.message ||
          'Unable to login. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={`login-page ${
        activeTheme === 'dark' ? 'login-dark' : 'login-light'
      }`}
    >
      <div className='login-layout'>
        {/* =================================
            LEFT SIDE - LOGIN FORM
        ================================= */}

        <section className='login-form-panel'>
          <div className='login-form-container'>
            {/* BACK TO HOME */}
            <button
              type='button'
              className='login-back-home'
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={17} />
              Back to Home
            </button>

            {/* MOBILE BRAND */}
            <Link to='/' className='login-mobile-brand'>
              <span className='login-brand-icon'>
                <GraduationCap size={24} />
              </span>

              <span className='login-brand-name'>
                Study<span>Flow</span>
              </span>
            </Link>

            {/* FORM HEADING */}
            <div className='login-form-heading'>
              <span className='login-form-eyebrow'>WELCOME BACK</span>

              <h2>Sign in to your account</h2>

              <p>Welcome back! Please enter your details to continue.</p>
            </div>

            {/* LOGIN FORM */}
            <form onSubmit={handleSubmit} className='login-form'>
              {/* EMAIL */}
              <div className='login-field'>
                <label htmlFor='login-email'>Email Address</label>

                <div className='login-input-box'>
                  <Mail size={19} />

                  <input
                    type='email'
                    id='login-email'
                    name='email'
                    placeholder='Enter your email address'
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete='email'
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className='login-field'>
                <div className='login-password-heading'>
                  <label htmlFor='login-password'>Password</label>

                  <Link to='/forgot-password'>Forgot Password?</Link>
                </div>

                <div className='login-input-box'>
                  <LockKeyhole size={19} />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    id='login-password'
                    name='password'
                    placeholder='Enter your password'
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete='current-password'
                    required
                  />

                  <button
                    type='button'
                    className='login-password-toggle'
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* SECURITY NOTE */}
              <div className='login-security-note'>
                <ShieldCheck size={17} />
                <span>Your account information stays protected.</span>
              </div>

              {/* SUBMIT */}
              <button
                type='submit'
                className='login-submit-button'
                disabled={loading}
              >
                <span>{loading ? 'Signing In...' : 'Sign In'}</span>

                {!loading && <ArrowRight size={19} />}

                {loading && <span className='login-spinner' />}
              </button>
            </form>

            {/* REGISTER */}
            <div className='login-register-text'>
              Don't have an account?
              <Link to='/register'> Create Account</Link>
            </div>

            {/* BOTTOM NOTE */}
            <div className='login-bottom-note'>
              <span />
              Your learning journey continues here
              <span />
            </div>
          </div>
        </section>

        {/* =================================
            RIGHT SIDE - INFORMATION
        ================================= */}

        <section className='login-visual-panel'>
          <div className='login-visual-decoration login-decoration-one' />
          <div className='login-visual-decoration login-decoration-two' />
          <div className='login-visual-decoration login-decoration-three' />

          <div className='login-visual-content'>
            {/* BRAND */}
            <Link to='/' className='login-brand'>
              <span className='login-brand-icon'>
                <GraduationCap size={27} />
              </span>

              <span className='login-brand-name'>
                Study<span>Flow</span>
              </span>
            </Link>

            {/* HERO CONTENT */}
            <motion.div
              className='login-hero-content'
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65 }}
            >
              <div className='login-hero-badge'>
                <Sparkles size={14} />
                YOUR PERSONAL LEARNING SPACE
              </div>

              <h1>
                Learn Better.
                <br />
                <span>Achieve More.</span>
              </h1>

              <p className='login-hero-description'>
                Bring your learning journey together. Organize your studies,
                plan your time and make every day a step towards your goals.
              </p>

              {/* FEATURES */}
              <div className='login-feature-list'>
                <div className='login-feature-item'>
                  <div className='login-feature-icon feature-purple'>
                    <BookOpen size={21} />
                  </div>

                  <div>
                    <h3>Organize Your Learning</h3>
                    <p>Keep subjects and study resources organized.</p>
                  </div>
                </div>

                <div className='login-feature-item'>
                  <div className='login-feature-icon feature-green'>
                    <CalendarDays size={21} />
                  </div>

                  <div>
                    <h3>Plan Your Schedule</h3>
                    <p>Build a routine that works for your goals.</p>
                  </div>
                </div>

                <div className='login-feature-item'>
                  <div className='login-feature-icon feature-orange'>
                    <Target size={21} />
                  </div>

                  <div>
                    <h3>Track Your Progress</h3>
                    <p>Stay focused and celebrate every milestone.</p>
                  </div>
                </div>
              </div>

              {/* LEARNING CARD */}
              <div className='login-learning-card'>
                <div className='login-learning-card-icon'>
                  <GraduationCap size={22} />
                </div>

                <div className='login-learning-card-text'>
                  <strong>Your goals are waiting.</strong>
                  <span>Let's make today count.</span>
                </div>

                <div className='login-learning-card-sparkle'>
                  <Sparkles size={20} />
                </div>
              </div>
            </motion.div>

            {/* FOOTER */}
            <div className='login-visual-footer'>
              © {new Date().getFullYear()} StudyFlow. All rights reserved.
            </div>
          </div>
        </section>
      </div>

      {/* =================================
          ERROR MESSAGE MODAL
      ================================= */}

      <AnimatePresence>
        {notice.open && (
          <motion.div
            className='login-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
          >
            <motion.div
              className='login-message-modal'
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 15 }}
              transition={{ duration: 0.2 }}
              onClick={e => e.stopPropagation()}
            >
              <button
                type='button'
                className='login-modal-close'
                onClick={closeModal}
                aria-label='Close message'
              >
                <X size={18} />
              </button>

              <div className='login-modal-icon'>
                <AlertCircle size={27} />
              </div>

              <h3>{notice.title}</h3>

              <p>{notice.message}</p>

              <button
                type='button'
                className='login-modal-button'
                onClick={closeModal}
              >
                Okay, Got It
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Login
