const express = require('express')

const {
  getDailyRoutines,
  createDailyRoutine,
  updateDailyRoutine,
  deleteDailyRoutine
} = require('../controllers/dailyRoutineController')

const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// All routes require authentication
router.use(authMiddleware)

router.get('/', getDailyRoutines)
router.post('/', createDailyRoutine)
router.put('/:id', updateDailyRoutine)
router.delete('/:id', deleteDailyRoutine)

module.exports = router
