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

// Email Password Reset
router.post(
  '/forgot-password/email/send-otp',
  passwordResetRateLimiter,
  sendEmailResetOtp
)

router.post(
  '/forgot-password/email/verify-otp',
  passwordResetRateLimiter,
  verifyEmailResetOtp
)

// Mobile Password Reset
router.post(
  '/forgot-password/mobile/send-otp',
  passwordResetRateLimiter,
  sendMobileResetOtp
)

router.post(
  '/forgot-password/mobile/verify-otp',
  passwordResetRateLimiter,
  verifyMobileResetOtp
)

// Common Reset Password API
router.post('/forgot-password/reset', passwordResetRateLimiter, resetPassword)

module.exports = router
