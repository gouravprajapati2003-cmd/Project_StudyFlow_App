import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

import {
  GraduationCap,
  User,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  BookOpen,
  Target
} from 'lucide-react'

import API from '../../services/api'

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

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [countryCode, setCountryCode] = useState('+91')
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobileNumber: '',
    password: '',
    confirmPassword: ''
  })

  const [agreeTerms, setAgreeTerms] = useState(false)
  const [error, setError] = useState('')

  const handleChange = e => {
    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]:
        name === 'mobileNumber' ? value.replace(/\D/g, '').slice(0, 14) : value
    }))

    setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')

    if (formData.mobileNumber.length < 7) {
      setError('Please enter a valid mobile number.')
      return
    }

    if (formData.password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (!agreeTerms) {
      setError('Please accept Terms & Conditions.')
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

      // Registration successful - go to Login
      navigate('/login')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Registration failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='register-page'>
      <div className='register-layout'>
        <section className='register-left'>
          <Link to='/' className='register-brand'>
            <span className='register-brand-icon'>
              <GraduationCap size={27} />
            </span>

            <span>
              Study<span>Flow</span>
            </span>
          </Link>

          <motion.div
            className='register-left-content'
            initial={{ opacity: 0, x: -25 }}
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

          <div className='register-copyright'>
            © {new Date().getFullYear()} StudyFlow. All rights reserved.
          </div>
        </section>

        <section className='register-right'>
          <motion.div
            className='register-card'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className='register-heading'>
              <span>GET STARTED FOR FREE</span>
              <h2>Create Account</h2>
              <p>Enter your details to create your StudyFlow account.</p>
            </div>

            <form onSubmit={handleSubmit}>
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
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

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
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div className='register-terms'>
                <input
                  type='checkbox'
                  id='agreeTerms'
                  checked={agreeTerms}
                  onChange={e => {
                    setAgreeTerms(e.target.checked)
                    setError('')
                  }}
                />

                <label htmlFor='agreeTerms'>
                  I agree to the <a href='#terms'>Terms & Conditions</a> and{' '}
                  <a href='#privacy'>Privacy Policy</a>.
                </label>
              </div>

              {error && (
                <div className='register-error' role='alert'>
                  {error}
                </div>
              )}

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
          </motion.div>
        </section>
      </div>
    </div>
  )
}

export default Register
