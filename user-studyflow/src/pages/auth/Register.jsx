import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import '../../styles/Register.css'

import {
  GraduationCap,
  User,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Target,
  X,
  AlertCircle
} from 'lucide-react'

import API from '../../services/api'
import { useTheme } from '../../context/ThemeContext'

const countryCodes = [
  { code: '+91', country: 'IN' },
  { code: '+1', country: 'US/CA' },
  { code: '+44', country: 'UK' },
  { code: '+61', country: 'AU' },
  { code: '+971', country: 'UAE' },
  { code: '+49', country: 'DE' },
  { code: '+33', country: 'FR' },
  { code: '+81', country: 'JP' }
]

const Register = () => {
  const navigate = useNavigate()
  const { activeTheme } = useTheme()

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [countryCode, setCountryCode] = useState('+91')
  const [loading, setLoading] = useState(false)
  const [modalMessage, setModalMessage] = useState('')

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobileNumber: '',
    password: '',
    confirmPassword: ''
  })

  const [agreeTerms, setAgreeTerms] = useState(false)

  const showError = message => {
    setModalMessage(message)
  }

  const closeModal = () => {
    setModalMessage('')
  }

  const handleChange = e => {
    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]:
        name === 'mobileNumber' ? value.replace(/\D/g, '').slice(0, 14) : value
    }))
  }

  const handleSubmit = async e => {
    e.preventDefault()

    if (!formData.firstName.trim()) {
      showError('Please enter your first name.')
      return
    }

    if (!formData.lastName.trim()) {
      showError('Please enter your last name.')
      return
    }

    if (formData.mobileNumber.length < 7) {
      showError('Please enter a valid mobile number.')
      return
    }

    if (formData.password.length < 8) {
      showError('Password must contain at least 8 characters.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      showError('Passwords do not match.')
      return
    }

    if (!agreeTerms) {
      showError('Please accept Terms & Conditions.')
      return
    }

    try {
      setLoading(true)

      const registrationData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        mobileNumber: `${countryCode}${formData.mobileNumber}`,
        password: formData.password
      }

      await API.post('/auth/register', registrationData)

      // Successful registration goes to Login.
      navigate('/login')
    } catch (err) {
      showError(
        err.response?.data?.message || 'Registration failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={`register-page ${
        activeTheme === 'dark' ? 'register-dark' : 'register-light'
      }`}
    >
      <div className='register-layout'>
        {/* LEFT REGISTER FORM SECTION */}

        <section className='register-right'>
          <motion.div
            className='register-form-wrapper'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* BACK TO LOGIN */}

            <Link to='/login' className='register-back-login'>
              <ArrowLeft size={16} />
              Back to Login
            </Link>

            <div className='register-card'>
              <div className='register-heading'>
                <span>GET STARTED FOR FREE</span>
                <h2>Create Account</h2>
                <p>Enter your details to create your StudyFlow account.</p>
              </div>

              <form onSubmit={handleSubmit}>
                {/* NAME */}

                <div className='register-name-row'>
                  <div className='register-field'>
                    <label htmlFor='firstName'>First Name</label>

                    <div className='register-input'>
                      <User size={18} />

                      <input
                        type='text'
                        id='firstName'
                        name='firstName'
                        placeholder='First name'
                        value={formData.firstName}
                        onChange={handleChange}
                        autoComplete='given-name'
                        required
                      />
                    </div>
                  </div>

                  <div className='register-field'>
                    <label htmlFor='lastName'>Last Name</label>

                    <div className='register-input'>
                      <User size={18} />

                      <input
                        type='text'
                        id='lastName'
                        name='lastName'
                        placeholder='Last name'
                        value={formData.lastName}
                        onChange={handleChange}
                        autoComplete='family-name'
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* EMAIL */}

                <div className='register-field'>
                  <label htmlFor='registerEmail'>Email Address</label>

                  <div className='register-input'>
                    <Mail size={18} />

                    <input
                      type='email'
                      id='registerEmail'
                      name='email'
                      placeholder='Enter your email'
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete='email'
                      required
                    />
                  </div>
                </div>

                {/* MOBILE */}

                <div className='register-field'>
                  <label htmlFor='mobileNumber'>Mobile Number</label>

                  <div className='register-mobile-input'>
                    <Phone size={18} className='register-phone-icon' />

                    <select
                      className='register-country-code'
                      value={countryCode}
                      onChange={e => setCountryCode(e.target.value)}
                      aria-label='Country code'
                    >
                      {countryCodes.map(item => (
                        <option key={item.code} value={item.code}>
                          {item.country} {item.code}
                        </option>
                      ))}
                    </select>

                    <input
                      type='tel'
                      id='mobileNumber'
                      name='mobileNumber'
                      placeholder='Mobile number'
                      value={formData.mobileNumber}
                      onChange={handleChange}
                      autoComplete='tel-national'
                      inputMode='numeric'
                      pattern='[0-9]{7,14}'
                      maxLength={14}
                      required
                    />
                  </div>
                </div>

                {/* PASSWORD */}

                <div className='register-field'>
                  <label htmlFor='registerPassword'>Password</label>

                  <div className='register-input'>
                    <LockKeyhole size={18} />

                    <input
                      type={showPassword ? 'text' : 'password'}
                      id='registerPassword'
                      name='password'
                      placeholder='Create password'
                      value={formData.password}
                      onChange={handleChange}
                      autoComplete='new-password'
                      minLength={8}
                      required
                    />

                    <button
                      type='button'
                      className='register-eye'
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* CONFIRM PASSWORD */}

                <div className='register-field'>
                  <label htmlFor='confirmPassword'>Confirm Password</label>

                  <div className='register-input'>
                    <LockKeyhole size={18} />

                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id='confirmPassword'
                      name='confirmPassword'
                      placeholder='Confirm password'
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      autoComplete='new-password'
                      required
                    />

                    <button
                      type='button'
                      className='register-eye'
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* TERMS */}

                <div className='register-terms'>
                  <input
                    type='checkbox'
                    id='agreeTerms'
                    checked={agreeTerms}
                    onChange={e => setAgreeTerms(e.target.checked)}
                  />

                  <label htmlFor='agreeTerms'>
                    I agree to the <a href='#terms'>Terms & Conditions</a> and{' '}
                    <a href='#privacy'>Privacy Policy</a>.
                  </label>
                </div>

                {/* SUBMIT */}

                <button
                  type='submit'
                  className='register-submit'
                  disabled={loading}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}

                  {!loading && <ArrowRight size={19} />}
                </button>
              </form>

              <div className='register-login-link'>
                Already have an account?
                <Link to='/login'> Sign In</Link>
              </div>

              <div className='register-security'>
                <LockKeyhole size={14} />
                Your information stays protected.
              </div>
            </div>
          </motion.div>
        </section>

        {/* RIGHT INFORMATION SECTION */}

        <section className='register-left'>
          {/* STUDYFLOW BRAND */}

          <Link to='/' className='register-brand'>
            <span className='register-brand-icon'>
              <GraduationCap size={27} />
            </span>

            <span>
              Study<span>Flow</span>
            </span>
          </Link>

          {/* INFORMATION CONTENT */}

          <motion.div
            className='register-left-content'
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className='register-tag'>YOUR JOURNEY STARTS HERE</span>

            <h1>
              Make Every
              <br />
              Study Hour
              <br />
              <span>Count.</span>
            </h1>

            <p>
              Create your StudyFlow account and bring your entire learning
              journey into one organized space.
            </p>

            {/* HIGHLIGHTS */}

            <div className='register-highlights'>
              <div className='register-highlight'>
                <div className='register-highlight-icon purple'>
                  <BookOpen size={21} />
                </div>

                <div>
                  <strong>Organize Your Studies</strong>
                  <p>Manage subjects and study materials.</p>
                </div>
              </div>

              <div className='register-highlight'>
                <div className='register-highlight-icon green'>
                  <Target size={21} />
                </div>

                <div>
                  <strong>Achieve Your Goals</strong>
                  <p>Plan your day and track your progress.</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* COPYRIGHT */}

          <div className='register-copyright'>
            © {new Date().getFullYear()} StudyFlow. All rights reserved.
          </div>
        </section>
      </div>

      {/* ERROR MESSAGE MODAL */}

      {modalMessage && (
        <div className='register-modal-overlay' onClick={closeModal}>
          <motion.div
            className='register-message-modal'
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            onClick={e => e.stopPropagation()}
            role='alertdialog'
            aria-modal='true'
            aria-labelledby='register-modal-title'
          >
            <button
              type='button'
              className='register-modal-close'
              onClick={closeModal}
              aria-label='Close message'
            >
              <X size={18} />
            </button>

            <div className='register-modal-icon'>
              <AlertCircle size={27} />
            </div>

            <h3 id='register-modal-title'>Registration Message</h3>

            <p>{modalMessage}</p>

            <button
              type='button'
              className='register-modal-button'
              onClick={closeModal}
            >
              Okay, Got it
            </button>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default Register
