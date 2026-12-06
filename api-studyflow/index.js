// Sentry must be loaded before other application modules
const Sentry = require('./instrument')

const dotenv = require('dotenv')
dotenv.config()

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')

const connectDB = require('./config/db')

const authRoutes = require('./routes/authRoutes')
const passwordResetRoutes = require('./routes/passwordResetRoutes')
const subjectRoutes = require('./routes/subjectRoutes')
const taskRoutes = require('./routes/taskRoutes')
const scheduleRoutes = require('./routes/scheduleRoutes')
const dailyRoutineRoutes = require('./routes/dailyRoutineRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')

const app = express()

// Trust proxy only when correctly configured
if (process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1)
}

// Security headers
app.use(helmet())

// CORS
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      return callback(new Error('Origin not allowed by CORS'))
    },
    credentials: true
  })
)

// Body parsers
app.use(express.json({ limit: '10mb' }))

app.use(
  express.urlencoded({
    extended: true,
    limit: '10mb'
  })
)

// Development logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
}

// Global API rate limiter
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many requests. Please try again later.'
  }
})

app.use('/api/', globalApiLimiter)

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/auth', passwordResetRoutes)
app.use('/api/subjects', subjectRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/schedule', scheduleRoutes)
app.use('/api/daily-routines', dailyRoutineRoutes)
app.use('/api/dashboard', dashboardRoutes)

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'StudyFlow API is running successfully'
  })
})

// Root API
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to StudyFlow API'
  })
})

// Sentry Express error handler
// Keep this after routes and before the custom error handler.
Sentry.setupExpressErrorHandler(app)

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found'
  })
})

// Centralized Error Handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err)
  }

  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode <= 599
      ? err.statusCode
      : Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
      ? err.status
      : 500

  if (process.env.NODE_ENV === 'development') {
    console.error('Server Error:', err)
  } else if (statusCode >= 500) {
    console.error('Internal Server Error')
  }

  const message =
    statusCode >= 500
      ? process.env.NODE_ENV === 'development'
        ? err.message
        : 'Internal Server Error'
      : err.message || 'Request failed'

  res.status(statusCode).json({
    success: false,
    message
  })
})

const PORT = process.env.PORT || 3000

// Start Server
const startServer = async () => {
  try {
    await connectDB()

    const server = app.listen(PORT, () => {
      console.log(`StudyFlow API running on port ${PORT}`)
    })

    // Graceful shutdown
    const shutdown = signal => {
      console.log(`${signal} received. Closing server...`)

      server.close(async () => {
        console.log('HTTP server closed')

        try {
          await Sentry.close(2000)
        } catch (error) {
          console.error('Sentry shutdown error:', error.message)
        }

        process.exit(0)
      })

      setTimeout(() => {
        console.error('Graceful shutdown timed out')
        process.exit(1)
      }, 10000).unref()
    }

    process.once('SIGTERM', () => shutdown('SIGTERM'))
    process.once('SIGINT', () => shutdown('SIGINT'))
  } catch (error) {
    console.error('Server Startup Failed:', error.message)

    Sentry.captureException(error)
    await Sentry.flush(2000)

    process.exit(1)
  }
}

startServer()
