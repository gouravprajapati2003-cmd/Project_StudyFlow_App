const { body } = require('express-validator')

// Common validation helpers
const allowedEducationTypes = [
  'School',
  'College',
  'University',
  'Coaching',
  'Competitive Exam',
  'Self Study'
]

const isPasswordWithinLimit = value => {
  return Buffer.byteLength(value, 'utf8') <= 72
}

// REGISTER VALIDATION
const registerValidator = [
  body('firstName')
    .isString()
    .withMessage('First name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ max: 50 })
    .withMessage('First name cannot exceed 50 characters'),

  body('lastName')
    .optional()
    .isString()
    .withMessage('Last name must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Last name cannot exceed 50 characters'),

  body('email')
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .custom(isPasswordWithinLimit)
    .withMessage('Password cannot exceed 72 bytes'),

  body('mobileNumber')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Mobile number must be a string')
    .bail()
    .trim()
    .isMobilePhone('any')
    .withMessage('Please provide a valid mobile number'),

  body('educationType')
    .optional()
    .isIn(allowedEducationTypes)
    .withMessage('Invalid education type')
]

// LOGIN VALIDATION
const loginValidator = [
  body('email')
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isLength({ max: 254 })
    .withMessage('Invalid email or password')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Password is required')
    .custom(isPasswordWithinLimit)
    .withMessage('Invalid email or password')
]

// UPDATE PROFILE VALIDATION
const updateProfileValidator = [
  body('firstName')
    .optional()
    .isString()
    .withMessage('First name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('First name cannot be empty')
    .isLength({ max: 50 })
    .withMessage('First name cannot exceed 50 characters'),

  body('lastName')
    .optional()
    .isString()
    .withMessage('Last name must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Last name cannot exceed 50 characters'),

  body('mobileNumber')
    .optional()
    .isString()
    .withMessage('Mobile number must be a string')
    .bail()
    .trim()
    .matches(/^\+[1-9]\d{7,14}$/)
    .withMessage('Enter a valid mobile number with country code'),

  body('educationType')
    .optional()
    .isIn(allowedEducationTypes)
    .withMessage('Invalid education type'),

  body('institution')
    .optional()
    .isString()
    .withMessage('Institution must be a string')
    .bail()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Institution cannot exceed 150 characters'),

  body('course')
    .optional()
    .isString()
    .withMessage('Course must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Course cannot exceed 100 characters'),

  body('className')
    .optional()
    .isString()
    .withMessage('Class name must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Class name cannot exceed 50 characters'),

  body('semester')
    .optional()
    .isString()
    .withMessage('Semester must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Semester cannot exceed 50 characters'),

  body('academicYear')
    .optional()
    .isString()
    .withMessage('Academic year must be a string')
    .bail()
    .trim()
    .isLength({ max: 30 })
    .withMessage('Academic year cannot exceed 30 characters')
]

// CHANGE PASSWORD VALIDATION
const changePasswordValidator = [
  body('currentPassword')
    .isString()
    .withMessage('Current password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Current password is required')
    .custom(isPasswordWithinLimit)
    .withMessage('Invalid current password'),

  body('newPassword')
    .isString()
    .withMessage('New password must be a string')
    .bail()
    .isLength({ min: 8 })
    .withMessage('New password must contain at least 8 characters')
    .custom(isPasswordWithinLimit)
    .withMessage('New password cannot exceed 72 bytes'),

  body('confirmNewPassword')
    .isString()
    .withMessage('Confirm password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('New password and confirm password do not match')
      }

      return true
    })
]

// SEND EMAIL RESET OTP
const sendEmailResetOtpValidator = [
  body('email')
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail()
]

// VERIFY EMAIL RESET OTP
const verifyEmailResetOtpValidator = [
  body('email')
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('otp')
    .isString()
    .withMessage('OTP must be a string')
    .bail()
    .matches(/^[A-Za-z0-9]{6}$/)
    .withMessage('OTP must be exactly 6 alphanumeric characters')
]

// SEND MOBILE RESET OTP
const sendMobileResetOtpValidator = [
  body('mobileNumber')
    .isString()
    .withMessage('Mobile number must be a string')
    .bail()
    .trim()
    .matches(/^\+[1-9]\d{7,14}$/)
    .withMessage('Enter a valid mobile number with country code')
]

// VERIFY MOBILE RESET OTP
const verifyMobileResetOtpValidator = [
  body('mobileNumber')
    .isString()
    .withMessage('Mobile number must be a string')
    .bail()
    .trim()
    .matches(/^\+[1-9]\d{7,14}$/)
    .withMessage('Enter a valid mobile number with country code'),

  body('otp')
    .isString()
    .withMessage('OTP must be a string')
    .bail()
    .matches(/^\d{6}$/)
    .withMessage('OTP must be exactly 6 digits')
]

// RESET PASSWORD VALIDATION
const resetPasswordValidator = [
  // Exactly one identity: Email OR Mobile
  body().custom((value, { req }) => {
    const email = req.body.email
    const mobileNumber = req.body.mobileNumber

    const hasEmail = typeof email === 'string' && email.trim().length > 0

    const hasMobile =
      typeof mobileNumber === 'string' && mobileNumber.trim().length > 0

    if (hasEmail === hasMobile) {
      throw new Error('Provide either email or mobile number, not both')
    }

    return true
  }),

  // Email validation
  body('email')
    .custom(value => {
      if (value === undefined || value === '') return true

      if (typeof value !== 'string') {
        throw new Error('Email must be a string')
      }

      return true
    })
    .bail()
    .if(value => typeof value === 'string' && value.trim() !== '')
    .trim()
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  // Mobile validation
  body('mobileNumber')
    .custom(value => {
      if (value === undefined || value === '') return true

      if (typeof value !== 'string') {
        throw new Error('Mobile number must be a string')
      }

      return true
    })
    .bail()
    .if(value => typeof value === 'string' && value.trim() !== '')
    .trim()
    .matches(/^\+[1-9]\d{7,14}$/)
    .withMessage('Enter a valid mobile number with country code'),

  // Reset token
  body('resetToken')
    .isString()
    .withMessage('Reset token must be a string')
    .bail()
    .matches(/^[a-fA-F0-9]{64}$/)
    .withMessage('Invalid or expired reset token'),

  // New password
  body('newPassword')
    .isString()
    .withMessage('New password must be a string')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .custom(isPasswordWithinLimit)
    .withMessage('Password cannot exceed 72 bytes'),

  // Confirm password
  body('confirmPassword')
    .isString()
    .withMessage('Confirm password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Passwords do not match')
      }

      return true
    })
]

module.exports = {
  registerValidator,
  loginValidator,
  updateProfileValidator,
  changePasswordValidator,
  sendEmailResetOtpValidator,
  verifyEmailResetOtpValidator,
  sendMobileResetOtpValidator,
  verifyMobileResetOtpValidator,
  resetPasswordValidator
}
