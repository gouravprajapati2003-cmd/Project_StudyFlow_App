const rateLimit = require('express-rate-limit')

const passwordResetRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,

  message: {
    success: false,
    message:
      'Too many password reset attempts. Please try again after 15 minutes.'
  },

  standardHeaders: 'draft-7',
  legacyHeaders: false
})

module.exports = passwordResetRateLimiter
