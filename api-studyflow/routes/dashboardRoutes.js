const express = require('express')
const router = express.Router()

const authMiddleware = require('../middleware/authMiddleware')

const { getDashboardOverview } = require('../controllers/dashboardController')

// All dashboard routes require authentication.
router.use(authMiddleware)

router.get('/overview', getDashboardOverview)

module.exports = router
