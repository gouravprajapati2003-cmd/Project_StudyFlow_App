const express = require('express')

const {
  getTasks,
  createTask,
  updateTask,
  deleteTask
} = require('../controllers/taskController')

const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// Authentication
router.use(authMiddleware)

// Task APIs
router.get('/', getTasks)
router.post('/', createTask)
router.put('/:id', updateTask)
router.delete('/:id', deleteTask)

module.exports = router
