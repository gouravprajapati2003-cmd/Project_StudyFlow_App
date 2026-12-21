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
  registerPushToken,
  removePushToken
} = require('../controllers/pushNotificationController')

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

// PUBLIC ROUTES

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

// ALL ROUTES BELOW REQUIRE AUTHENTICATION

router.use(authMiddleware)

const {
  registerPushToken,
  removePushToken
} = require('../controllers/pushNotificationController')

// GET PROFILE
router.get('/me', getMyProfile)

// UPDATE PROFILE
router.put(
  '/update-profile',
  updateProfileValidator,
  validateRequest,
  updateMyProfile
)

// UPLOAD PROFILE PHOTO
router.put(
  '/upload-profile-photo',
  upload.single('profilePhoto'),
  uploadProfilePhoto
)

// REMOVE PROFILE PHOTO
router.delete('/remove-profile-photo', removeProfilePhoto)

// CHANGE PASSWORD
router.put(
  '/change-password',
  changePasswordValidator,
  validateRequest,
  changePassword
)

module.exports = router
