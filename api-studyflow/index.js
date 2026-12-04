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
const taskRoutes = require ('./routes/taskRoutes.js')
const scheduleRoutes = require('./routes/scheduleRoutes')
const dailyRoutineRoutes = require('./routes/dailyRoutineRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')

const app = express()

// Security
app.use(helmet())

// CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true
  })
)

// Body Parser
app.use(express.json({ limit: '10mb' }))

app.use(
  express.urlencoded({
    extended: true,
    limit: '10mb'
  })
)

// Logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
}

// Global API Rate Limiter
app.use(
  '/api/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,

    message: {
      success: false,
      message: 'Too many requests. Please try again later.'
    },

    standardHeaders: 'draft-7',
    legacyHeaders: false
  })
)

// Routes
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

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found'
  })
})

// Centralized Error Handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err)

  const statusCode = err.status || err.statusCode || 500

  const message =
    process.env.NODE_ENV === 'development'
      ? err.message
      : statusCode >= 500
      ? 'Internal Server Error'
      : err.message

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

    app.listen(PORT, () => {
      console.log(`StudyFlow API running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server Startup Failed:', error.message)
    process.exit(1)
  }
}

startServer()
