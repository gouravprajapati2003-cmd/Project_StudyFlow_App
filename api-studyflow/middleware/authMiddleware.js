const jwt = require('jsonwebtoken')
const User = require('../models/User')

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    // Check authorization header
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      })
    }

    const token = authHeader.slice(7).trim()

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required'
      })
    }

    // Ensure JWT secret is configured
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured')

      return res.status(500).json({
        success: false,
        message: 'Internal Server Error'
      })
    }

    // Verify JWT
    let decoded

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256']
      })
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token'
      })
    }

    // Validate required token claims
    if (!decoded || typeof decoded.id !== 'string' || !decoded.id.trim()) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token'
      })
    }

    // Find authenticated user
    const user = await User.findById(decoded.id)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      })
    }

    // Check token version
    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.'
      })
    }

    // Check account status
    if (user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive'
      })
    }

    // Attach authenticated user to request
    req.user = user

    next()
  } catch (error) {
    // Database and unexpected server errors
    console.error('Authentication Middleware Error:', error)

    return res.status(500).json({
      success: false,
      message: 'Internal Server Error'
    })
  }
}

module.exports = authMiddleware
