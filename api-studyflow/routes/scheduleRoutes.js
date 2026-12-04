const express = require('express')

const {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule
} = require('../controllers/scheduleController')

const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// All schedule routes require authentication
router.use(authMiddleware)

// GET all activities
router.get('/', getSchedules)

// CREATE activity
router.post('/', createSchedule)

// UPDATE activity
router.put('/:id', updateSchedule)

// DELETE activity
router.delete('/:id', deleteSchedule)

module.exports = router
