const rateLimit = require('express-rate-limit')

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.'
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false
})

module.exports = authRateLimiter
