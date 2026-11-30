import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'

import {
  GraduationCap,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Target
} from 'lucide-react'

import API from '../../services/api'

const Login = () => {
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setUser } = useAuth()

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })

    setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()

    try {
      setLoading(true)
      setError('')

      const response = await API.post('/auth/login', formData)

      const { token, user } = response.data

      // Save authentication details
      localStorage.setItem('userToken', token)
      localStorage.setItem(
        'userName',
        `${user.firstName} ${user.lastName || ''}`.trim()
      )
      localStorage.setItem('userEmail', user.email)
      localStorage.setItem('isLoggedIn', 'true')
      localStorage.setItem('userData', JSON.stringify(user))
      setUser(user)

      // Navigate to dashboard
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='auth-page'>
      <div className='container-fluid'>
        <div className='row min-vh-100'>
          {/* LEFT SIDE - BRANDING */}
          <div className='col-lg-6 auth-left-panel'>
            <div className='auth-brand'>
              <span className='auth-brand-icon'>
                <GraduationCap size={28} />
              </span>

              <span>
                Study<span className='gradient-text'>Flow</span>
              </span>
            </div>

            <motion.div
              className='auth-left-content'
              initial={{ opacity: 0, x: -35 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7 }}
            >
              <span className='auth-welcome-badge'>
                YOUR LEARNING JOURNEY STARTS HERE
              </span>

              <h1>
                Welcome Back!
                <br />
                <span className='gradient-text'>Keep Growing.</span>
              </h1>

              <p>
                Your goals are waiting for you. Log in to organize your studies,
                manage your schedule and stay ahead every day.
              </p>

              <div className='auth-benefits'>
                <div className='auth-benefit-item'>
                  <span className='auth-benefit-icon purple'>
                    <BookOpen size={21} />
                  </span>

                  <div>
                    <strong>Organize Your Learning</strong>
                    <span>Keep all your subjects in one place.</span>
                  </div>
                </div>

                <div className='auth-benefit-item'>
                  <span className='auth-benefit-icon green'>
                    <CalendarDays size={21} />
                  </span>

                  <div>
                    <strong>Plan Your Schedule</strong>
                    <span>Make every study hour count.</span>
                  </div>
                </div>

                <div className='auth-benefit-item'>
                  <span className='auth-benefit-icon orange'>
                    <Target size={21} />
                  </span>

                  <div>
                    <strong>Achieve Your Goals</strong>
                    <span>Track progress and keep improving.</span>
                  </div>
                </div>
              </div>
            </motion.div>

            <div className='auth-left-footer'>
              © {new Date().getFullYear()} StudyFlow. All rights reserved.
            </div>
          </div>

          {/* RIGHT SIDE - LOGIN FORM */}
          <div className='col-lg-6 auth-right-panel'>
            <motion.div
              className='auth-form-wrapper'
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className='auth-form-heading'>
                <span className='auth-form-label'>WELCOME BACK</span>

                <h2>Sign In to Your Account</h2>

                <p>Enter your details to continue your learning journey.</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className='auth-input-group'>
                  <label htmlFor='login-email'>Email Address</label>

                  <div className='auth-input-wrapper'>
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

                <div className='auth-input-group'>
                  <div className='auth-label-row'>
                    <label htmlFor='login-password'>Password</label>

                    <a href='/forgot-password'>Forgot Password?</a>
                  </div>

                  <div className='auth-input-wrapper'>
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
                      className='password-toggle'
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {/* API ERROR */}
                {error && (
                  <div className='alert alert-danger py-2' role='alert'>
                    {error}
                  </div>
                )}

                <button
                  type='submit'
                  className='auth-submit-btn'
                  disabled={loading}
                >
                  {loading ? 'Signing In...' : 'Sign In'}

                  {!loading && <ArrowRight size={19} />}
                </button>
              </form>

              <div className='auth-register-link'>
                Don't have an account?
                <a href='/register'> Create Account</a>
              </div>

              <div className='auth-security-note'>
                <LockKeyhole size={15} />
                Your account information stays protected.
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
