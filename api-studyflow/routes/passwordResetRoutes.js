const express = require('express')
const router = express.Router()

const {
  sendEmailResetOtp,
  verifyEmailResetOtp,
  sendMobileResetOtp,
  verifyMobileResetOtp,
  resetPassword
} = require('../controllers/passwordResetController')

const passwordResetRateLimiter = require('../middleware/passwordResetRateLimiter')
const validateRequest = require('../middleware/validateRequest')

const {
  sendEmailResetOtpValidator,
  verifyEmailResetOtpValidator,
  sendMobileResetOtpValidator,
  verifyMobileResetOtpValidator,
  resetPasswordValidator
} = require('../validators/authValidator')

// Email Password Reset
router.post(
  '/forgot-password/email/send-otp',
  passwordResetRateLimiter,
  sendEmailResetOtpValidator,
  validateRequest,
  sendEmailResetOtp
)

router.post(
  '/forgot-password/email/verify-otp',
  passwordResetRateLimiter,
  verifyEmailResetOtpValidator,
  validateRequest,
  verifyEmailResetOtp
)

// Mobile Password Reset
router.post(
  '/forgot-password/mobile/send-otp',
  passwordResetRateLimiter,
  sendMobileResetOtpValidator,
  validateRequest,
  sendMobileResetOtp
)

router.post(
  '/forgot-password/mobile/verify-otp',
  passwordResetRateLimiter,
  verifyMobileResetOtpValidator,
  validateRequest,
  verifyMobileResetOtp
)

// Common Reset Password API
router.post(
  '/forgot-password/reset',
  passwordResetRateLimiter,
  resetPasswordValidator,
  validateRequest,
  resetPassword
)

module.exports = router
