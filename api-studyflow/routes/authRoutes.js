const express = require('express')
const router = express.Router()

const {
  registerUser,
  loginUser,
  getMyProfile,
  updateMyProfile,
  uploadProfilePhoto,
  changePassword,
  removeProfilePhoto
} = require('../controllers/authController')

const {
  registerValidator,
  loginValidator,
  updateProfileValidator,
  changePasswordValidator
} = require('../validators/authValidator')

const validateRequest = require('../middleware/validateRequest')

const authMiddleware = require('../middleware/authMiddleware')
const upload = require('../middleware/uploadMiddleware')
const authRateLimiter = require('../middleware/authRateLimiter')

// Public Routes
router.post(
  '/register',
  authRateLimiter,
  registerValidator,
  validateRequest,
  registerUser
)

router.post(
  '/login',
  authRateLimiter,
  loginValidator,
  validateRequest,
  loginUser
)

// Protected Routes
router.get('/me', authMiddleware, getMyProfile)

router.put(
  '/update-profile',
  authMiddleware,
  updateProfileValidator,
  validateRequest,
  updateMyProfile
)

router.put(
  '/upload-profile-photo',
  authMiddleware,
  upload.single('profilePhoto'),
  uploadProfilePhoto
)

router.delete('/remove-profile-photo', authMiddleware, removeProfilePhoto)

router.put(
  '/change-password',
  authMiddleware,
  changePasswordValidator,
  validateRequest,
  changePassword
)

module.exports = router
