import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import '../../styles/ForgotPassword.css'

import {
  GraduationCap,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  X,
  AlertCircle,
  Info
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

const ForgotPassword = () => {
  const { activeTheme } = useTheme()

  const [step, setStep] = useState(1)
  const [method, setMethod] = useState('email')
  const [countryCode, setCountryCode] = useState('+91')

  const [email, setEmail] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const fullMobileNumber = `${countryCode}${mobileNumber}`
  const recoveryValue = method === 'email' ? email : fullMobileNumber

  const closeMessage = () => {
    setError('')
    setInfo('')
  }

  const handleMethodChange = value => {
    setMethod(value)
    closeMessage()
    setOtp('')
    setResetToken('')
  }

  // STEP 1: SEND OTP
  const handleSendOTP = async e => {
    e.preventDefault()
    closeMessage()

    // Mobile OTP is temporarily unavailable. Do not call the SMS API.
    if (method === 'mobile') {
      setInfo(
        'Mobile OTP service is currently unavailable. Please use Email OTP to reset your password.'
      )
      return
    }

    if (method === 'email' && !email.trim()) {
      setError('Please enter your registered email address.')
      return
    }

    if (method === 'mobile') {
      if (!/^\d{7,14}$/.test(mobileNumber)) {
        setError('Please enter a valid mobile number.')
        return
      }

      if (!/^\+[1-9]\d{7,14}$/.test(fullMobileNumber)) {
        setError('Please enter a valid mobile number with country code.')
        return
      }
    }

    try {
      setLoading(true)

      const endpoint =
        method === 'email'
          ? '/auth/forgot-password/email/send-otp'
          : '/auth/forgot-password/mobile/send-otp'

      const payload =
        method === 'email'
          ? { email: email.trim().toLowerCase() }
          : { mobileNumber: fullMobileNumber }

      const response = await API.post(endpoint, payload)

      setOtp('')
      setResetToken('')
      setStep(2)
      setInfo(response.data.message || 'OTP sent successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to send OTP. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // STEP 2: VERIFY OTP
  const handleVerifyOTP = async e => {
    e.preventDefault()
    closeMessage()

    const validOTP =
      method === 'email' ? /^[A-Za-z0-9]{6}$/.test(otp) : /^\d{6}$/.test(otp)

    if (!validOTP) {
      setError(
        method === 'email'
          ? 'Please enter a valid 6-character OTP.'
          : 'Please enter a valid 6-digit OTP.'
      )
      return
    }

    try {
      setLoading(true)

      const endpoint =
        method === 'email'
          ? '/auth/forgot-password/email/verify-otp'
          : '/auth/forgot-password/mobile/verify-otp'

      const payload =
        method === 'email'
          ? { email: email.trim().toLowerCase(), otp }
          : { mobileNumber: fullMobileNumber, otp }

      const response = await API.post(endpoint, payload)

      if (!response.data.resetToken) {
        throw new Error('Reset token was not received from server.')
      }

      setResetToken(response.data.resetToken)
      setStep(3)
      setInfo(response.data.message || 'OTP verified successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Invalid OTP. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // STEP 3: RESET PASSWORD
  const handleResetPassword = async e => {
    e.preventDefault()
    closeMessage()

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (!resetToken) {
      setError('Please verify your OTP again.')
      setStep(2)
      return
    }

    try {
      setLoading(true)

      const payload = {
        resetToken,
        newPassword: password,
        confirmPassword
      }

      if (method === 'email') {
        payload.email = email.trim().toLowerCase()
      } else {
        payload.mobileNumber = fullMobileNumber
      }

      const response = await API.post('/auth/forgot-password/reset', payload)

      setStep(4)
      setInfo(response.data.message || 'Password reset successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to reset password. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // RESEND OTP
  const handleResendOTP = async () => {
    closeMessage()
    setOtp('')

    try {
      setLoading(true)

      const endpoint =
        method === 'email'
          ? '/auth/forgot-password/email/send-otp'
          : '/auth/forgot-password/mobile/send-otp'

      const payload =
        method === 'email'
          ? { email: email.trim().toLowerCase() }
          : { mobileNumber: fullMobileNumber }

      const response = await API.post(endpoint, payload)

      setInfo(response.data.message || 'OTP sent again successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to resend OTP. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleBack = () => {
    if (loading) return

    closeMessage()
    setStep(current => Math.max(1, current - 1))
  }

  return (
    <div
      className={`forgot-page ${
        activeTheme === 'dark' ? 'forgot-dark' : 'forgot-light'
      }`}
    >
      <div className='forgot-layout'>
        {/* LEFT SIDE - FORGOT PASSWORD FORM */}

        <section className='forgot-left'>
          <motion.div
            className='forgot-card'
            key={step}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            {/* BACK TO LOGIN */}

            {step !== 4 && (
              <Link to='/login' className='forgot-top-back'>
                <ArrowLeft size={17} />
                Back to Login
              </Link>
            )}

            {/* PROGRESS */}

            {step !== 4 && (
              <div className='forgot-progress'>
                {[1, 2, 3].map(item => (
                  <div
                    key={item}
                    className={`forgot-progress-item ${
                      step >= item ? 'active' : ''
                    }`}
                  />
                ))}
              </div>
            )}

            {/* STEP 1 */}

            {step === 1 && (
              <>
                <div className='forgot-heading'>
                  <div className='forgot-step-icon'>
                    <LockKeyhole size={25} />
                  </div>

                  <span>ACCOUNT RECOVERY</span>
                  <h2>Forgot Password?</h2>

                  <p>Choose how you want to receive your verification OTP.</p>
                </div>

                <div className='forgot-method-selector'>
                  <button
                    type='button'
                    className={`forgot-method ${
                      method === 'email' ? 'selected' : ''
                    }`}
                    onClick={() => handleMethodChange('email')}
                    disabled={loading}
                  >
                    <Mail size={21} />

                    <span>
                      <strong>Email</strong>
                      <small>Receive OTP by email</small>
                    </span>

                    <span className='forgot-method-radio' />
                  </button>

                  <button
                    type='button'
                    className={`forgot-method ${
                      method === 'mobile' ? 'selected' : ''
                    }`}
                    onClick={() => handleMethodChange('mobile')}
                    disabled={loading}
                  >
                    <Phone size={21} />

                    <span>
                      <strong>Mobile</strong>
                      <small>Receive OTP by SMS</small>
                    </span>

                    <span className='forgot-method-radio' />
                  </button>
                </div>

                <form onSubmit={handleSendOTP}>
                  {method === 'email' ? (
                    <div className='forgot-field'>
                      <label htmlFor='forgotEmail'>
                        Registered Email Address
                      </label>

                      <div className='forgot-input'>
                        <Mail size={19} />

                        <input
                          type='email'
                          id='forgotEmail'
                          placeholder='Enter your registered email'
                          value={email}
                          onChange={e => {
                            setEmail(e.target.value)
                            closeMessage()
                          }}
                          autoComplete='email'
                          required
                        />
                      </div>
                    </div>
                  ) : (
                    <div className='forgot-field'>
                      <label htmlFor='forgotMobile'>
                        Registered Mobile Number
                      </label>

                      <div className='forgot-mobile-input'>
                        <Phone size={19} className='forgot-phone-icon' />

                        <select
                          className='forgot-country-code'
                          value={countryCode}
                          onChange={e => {
                            setCountryCode(e.target.value)
                            closeMessage()
                          }}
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
                          id='forgotMobile'
                          placeholder='Mobile number'
                          value={mobileNumber}
                          onChange={e => {
                            setMobileNumber(
                              e.target.value.replace(/\D/g, '').slice(0, 14)
                            )
                            closeMessage()
                          }}
                          autoComplete='tel-national'
                          inputMode='numeric'
                          pattern='[0-9]{7,14}'
                          maxLength={14}
                          required
                        />
                      </div>

                      <small className='forgot-field-hint'>
                        Select your country code and enter digits only.
                      </small>
                    </div>
                  )}

                  <button
                    type='submit'
                    className='forgot-submit'
                    disabled={loading}
                  >
                    {loading ? 'Sending OTP...' : 'Send OTP'}
                    {!loading && <ArrowRight size={19} />}
                  </button>
                </form>
              </>
            )}

            {/* STEP 2 */}

            {step === 2 && (
              <>
                <div className='forgot-heading'>
                  <div className='forgot-step-icon'>
                    {method === 'email' ? (
                      <Mail size={25} />
                    ) : (
                      <Phone size={25} />
                    )}
                  </div>

                  <span>VERIFICATION</span>
                  <h2>Verify OTP</h2>

                  <p>
                    Enter the {method === 'email' ? '6-character' : '6-digit'}{' '}
                    OTP sent to
                    <strong> {recoveryValue}</strong>.
                  </p>
                </div>

                <form onSubmit={handleVerifyOTP}>
                  <div className='forgot-field'>
                    <label htmlFor='forgotOtp'>
                      {method === 'email' ? '6-Character OTP' : '6-Digit OTP'}
                    </label>

                    <div className='forgot-input'>
                      <LockKeyhole size={19} />

                      <input
                        type='text'
                        id='forgotOtp'
                        placeholder={
                          method === 'email'
                            ? 'Enter 6-character OTP'
                            : 'Enter 6-digit OTP'
                        }
                        value={otp}
                        onChange={e => {
                          const value =
                            method === 'email'
                              ? e.target.value
                                  .replace(/[^a-zA-Z0-9]/g, '')
                                  .slice(0, 6)
                              : e.target.value.replace(/\D/g, '').slice(0, 6)

                          setOtp(value)
                          closeMessage()
                        }}
                        inputMode={method === 'email' ? 'text' : 'numeric'}
                        maxLength={6}
                        autoComplete='one-time-code'
                        required
                      />
                    </div>
                  </div>

                  <button
                    type='submit'
                    className='forgot-submit'
                    disabled={loading}
                  >
                    {loading ? 'Verifying...' : 'Verify OTP'}
                    {!loading && <ArrowRight size={19} />}
                  </button>
                </form>

                <div className='forgot-resend'>
                  Didn't receive the OTP?
                  <button
                    type='button'
                    onClick={handleResendOTP}
                    disabled={loading}
                  >
                    Resend OTP
                  </button>
                </div>
              </>
            )}

            {/* STEP 3 */}

            {step === 3 && (
              <>
                <div className='forgot-heading'>
                  <div className='forgot-step-icon'>
                    <LockKeyhole size={25} />
                  </div>

                  <span>CREATE NEW PASSWORD</span>
                  <h2>Reset Password</h2>

                  <p>Set a new password for your StudyFlow account.</p>
                </div>

                <form onSubmit={handleResetPassword}>
                  <div className='forgot-field'>
                    <label htmlFor='newPassword'>New Password</label>

                    <div className='forgot-input'>
                      <LockKeyhole size={19} />

                      <input
                        type={showPassword ? 'text' : 'password'}
                        id='newPassword'
                        placeholder='Enter new password'
                        value={password}
                        onChange={e => {
                          setPassword(e.target.value)
                          closeMessage()
                        }}
                        minLength={8}
                        autoComplete='new-password'
                        required
                      />

                      <button
                        type='button'
                        className='forgot-eye'
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className='forgot-field'>
                    <label htmlFor='confirmNewPassword'>Confirm Password</label>

                    <div className='forgot-input'>
                      <LockKeyhole size={19} />

                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        id='confirmNewPassword'
                        placeholder='Confirm new password'
                        value={confirmPassword}
                        onChange={e => {
                          setConfirmPassword(e.target.value)
                          closeMessage()
                        }}
                        autoComplete='new-password'
                        required
                      />

                      <button
                        type='button'
                        className='forgot-eye'
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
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

                  <button
                    type='submit'
                    className='forgot-submit'
                    disabled={loading}
                  >
                    {loading ? 'Resetting Password...' : 'Reset Password'}
                    {!loading && <ArrowRight size={19} />}
                  </button>
                </form>
              </>
            )}

            {/* STEP 4 */}

            {step === 4 && (
              <div className='forgot-success'>
                <div className='forgot-success-icon'>
                  <CheckCircle2 size={42} />
                </div>

                <span>PASSWORD RESET COMPLETE</span>
                <h2>All Done!</h2>

                <p>
                  Your password has been successfully reset. You can now sign in
                  using your new password.
                </p>

                <Link to='/login' className='forgot-submit'>
                  Back to Login
                  <ArrowRight size={19} />
                </Link>
              </div>
            )}

            {/* BOTTOM NAVIGATION */}

            {step !== 4 && (
              <div className='forgot-back'>
                <button
                  type='button'
                  onClick={handleBack}
                  disabled={step === 1 || loading}
                >
                  <ArrowLeft size={16} />
                  Previous Step
                </button>

                <span>Secure Account Recovery</span>
              </div>
            )}
          </motion.div>
        </section>

        {/* RIGHT SIDE - INFORMATION PANEL */}

        <section className='forgot-right'>
          <div className='forgot-info-panel'>
            <Link to='/login' className='forgot-brand'>
              <span className='forgot-brand-icon'>
                <GraduationCap size={27} />
              </span>

              <span className='forgot-brand-name'>
                Study<span>Flow</span>
              </span>
            </Link>

            <motion.div
              className='forgot-right-content'
              initial={{ opacity: 0, x: 25 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className='forgot-tag'>YOUR ACCOUNT, YOUR CONTROL</span>

              <h1>
                Get Back
                <br />
                On Track
                <br />
                <span>With StudyFlow.</span>
              </h1>

              <p>
                A forgotten password shouldn't stop your progress. Recover your
                account using your registered email or mobile number.
              </p>

              <div className='forgot-benefit'>
                <div className='forgot-benefit-icon'>
                  <ShieldCheck size={22} />
                </div>

                <div>
                  <strong>Secure Account Recovery</strong>
                  <p>Choose your preferred verification method.</p>
                </div>
              </div>

              <div className='forgot-benefit forgot-second-benefit'>
                <div className='forgot-benefit-icon'>
                  <CheckCircle2 size={22} />
                </div>

                <div>
                  <strong>Simple Verification</strong>
                  <p>Verify your identity and create a new password.</p>
                </div>
              </div>
            </motion.div>

            <div className='forgot-copyright'>
              © {new Date().getFullYear()} StudyFlow. All rights reserved.
            </div>
          </div>
        </section>
      </div>

      {/* MESSAGE MODAL */}

      <AnimatePresence>
        {(error || info) && (
          <motion.div
            className='forgot-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMessage}
          >
            <motion.div
              className={`forgot-message-modal ${
                error ? 'error-modal' : 'info-modal'
              }`}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={e => e.stopPropagation()}
              role='alertdialog'
              aria-modal='true'
            >
              <button
                type='button'
                className='forgot-modal-close'
                onClick={closeMessage}
                aria-label='Close message'
              >
                <X size={18} />
              </button>

              <div className='forgot-modal-icon'>
                {error ? <AlertCircle size={27} /> : <Info size={27} />}
              </div>

              <h3>{error ? 'Something went wrong' : 'Information'}</h3>

              <p>{error || info}</p>

              <button
                type='button'
                className='forgot-modal-button'
                onClick={closeMessage}
              >
                Okay
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ForgotPassword
