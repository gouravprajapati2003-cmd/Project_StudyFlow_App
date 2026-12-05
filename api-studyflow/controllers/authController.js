const User = require('../models/User')
const generateToken = require('../utils/generateToken')
const cloudinary = require('../config/cloudinary')

// Common helpers
const isString = value => typeof value === 'string'

const normalizeString = value => (isString(value) ? value.trim() : '')

const sendServerError = (res, message, error) => {
  console.error(message, error)

  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? error.message : message
  })
}

// REGISTER STUDENT
const registerUser = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      educationType,
      mobileNumber
    } = req.body

    if (
      !isString(firstName) ||
      !isString(email) ||
      !isString(password) ||
      !firstName.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'First name, email and password are required'
      })
    }

    if (lastName !== undefined && !isString(lastName)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid last name'
      })
    }

    if (mobileNumber !== undefined && !isString(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid mobile number'
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters'
      })
    }

    if (password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Password cannot exceed 128 characters'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    if (
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      })
    }

    if (firstName.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: 'First name cannot exceed 50 characters'
      })
    }

    if (lastName && lastName.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Last name cannot exceed 50 characters'
      })
    }

    const normalizedMobile = normalizeString(mobileNumber)

    const allowedEducationTypes = [
      'School',
      'College',
      'University',
      'Coaching',
      'Competitive Exam',
      'Self Study'
    ]

    if (
      educationType !== undefined &&
      !allowedEducationTypes.includes(educationType)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid education type'
      })
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    })

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    const user = await User.create({
      firstName: firstName.trim(),
      lastName: normalizeString(lastName),
      email: normalizedEmail,
      mobileNumber: normalizedMobile,
      password,
      educationType
    })

    const token = generateToken(user)

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        profilePhoto: user.profilePhoto,
        educationType: user.educationType
      }
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    return sendServerError(res, 'Registration failed', error)
  }
}

// LOGIN STUDENT
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!isString(email) || !isString(password) || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      })
    }

    if (password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const user = await User.findOne({
      email: normalizedEmail
    }).select('+password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    if (user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive'
      })
    }

    const isMatch = await user.comparePassword(password)

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    const token = generateToken(user)

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        profilePhoto: user.profilePhoto,
        educationType: user.educationType
      }
    })
  } catch (error) {
    return sendServerError(res, 'Login failed', error)
  }
}

// GET STUDENT PROFILE
const getMyProfile = async (req, res) => {
  try {
    const user = req.user

    return res.status(200).json({
      success: true,
      message: 'Profile fetched successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        mobileNumberVerified: user.mobileNumberVerified,
        profilePhoto: user.profilePhoto,
        educationType: user.educationType,
        institution: user.institution,
        course: user.course,
        className: user.className,
        semester: user.semester,
        academicYear: user.academicYear,
        createdAt: user.createdAt
      }
    })
  } catch (error) {
    return sendServerError(res, 'Unable to fetch profile', error)
  }
}

// UPDATE STUDENT PROFILE
const updateMyProfile = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      mobileNumber,
      educationType,
      institution,
      course,
      className,
      semester,
      academicYear
    } = req.body

    const allowedEducationTypes = [
      'School',
      'College',
      'University',
      'Coaching',
      'Competitive Exam',
      'Self Study'
    ]

    const stringFields = {
      firstName: 50,
      lastName: 50,
      mobileNumber: 20,
      institution: 150,
      course: 100,
      className: 50,
      semester: 50,
      academicYear: 30
    }

    const inputFields = {
      firstName,
      lastName,
      mobileNumber,
      institution,
      course,
      className,
      semester,
      academicYear
    }

    const updateFields = {}

    for (const [field, value] of Object.entries(inputFields)) {
      if (value === undefined) continue

      if (!isString(value)) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`
        })
      }

      const normalizedValue = value.trim()

      if (normalizedValue.length > stringFields[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} cannot exceed ${stringFields[field]} characters`
        })
      }

      if (field === 'firstName' && !normalizedValue) {
        return res.status(400).json({
          success: false,
          message: 'First name cannot be empty'
        })
      }

      updateFields[field] = normalizedValue
    }

    if (educationType !== undefined) {
      if (!allowedEducationTypes.includes(educationType)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid education type'
        })
      }

      updateFields.educationType = educationType
    }

    // Reset verification when mobile number changes
    if (
      updateFields.mobileNumber !== undefined &&
      updateFields.mobileNumber !== req.user.mobileNumber
    ) {
      updateFields.mobileNumberVerified = false
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one field to update'
      })
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      {
        new: true,
        runValidators: true
      }
    )

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        mobileNumberVerified: user.mobileNumberVerified,
        profilePhoto: user.profilePhoto,
        educationType: user.educationType,
        institution: user.institution,
        course: user.course,
        className: user.className,
        semester: user.semester,
        academicYear: user.academicYear
      }
    })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid profile information'
      })
    }

    return sendServerError(res, 'Profile update failed', error)
  }
}

// UPLOAD PROFILE PHOTO
const uploadProfilePhoto = async (req, res) => {
  let uploadedPublicId = ''

  try {
    if (!req.file || !req.file.buffer || !req.file.buffer.length) {
      return res.status(400).json({
        success: false,
        message: 'Please select a profile image'
      })
    }

    if (!req.file.mimetype?.startsWith('image/')) {
      return res.status(400).json({
        success: false,
        message: 'Only image files are allowed'
      })
    }

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'studyflow/profile-photos',
          resource_type: 'image',
          transformation: [
            { width: 500, height: 500, crop: 'limit' },
            { quality: 'auto', fetch_format: 'auto' }
          ]
        },
        (error, result) => {
          if (error) return reject(error)
          if (!result?.public_id || !result?.secure_url) {
            return reject(new Error('Invalid Cloudinary upload response'))
          }

          resolve(result)
        }
      )

      stream.end(req.file.buffer)
    })

    uploadedPublicId = uploadResult.public_id

    const oldPublicId = user.profilePhotoPublicId

    user.profilePhoto = uploadResult.secure_url
    user.profilePhotoPublicId = uploadResult.public_id

    await user.save()

    uploadedPublicId = ''

    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId)
      } catch (deleteError) {
        console.error('Old profile photo deletion failed:', deleteError.message)
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Profile photo uploaded successfully',
      profilePhoto: user.profilePhoto
    })
  } catch (error) {
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId)
      } catch (deleteError) {
        console.error('Cloudinary cleanup failed:', deleteError.message)
      }
    }

    return sendServerError(res, 'Profile photo upload failed', error)
  }
}

// REMOVE PROFILE PHOTO
const removeProfilePhoto = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    const oldPublicId = user.profilePhotoPublicId

    user.profilePhoto = ''
    user.profilePhotoPublicId = ''

    await user.save()

    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId)
      } catch (deleteError) {
        console.error('Cloudinary photo deletion failed:', deleteError.message)
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Profile photo removed successfully',
      profilePhoto: ''
    })
  } catch (error) {
    return sendServerError(res, 'Unable to remove profile photo', error)
  }
}

// CHANGE STUDENT PASSWORD
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body

    if (
      !isString(currentPassword) ||
      !isString(newPassword) ||
      !isString(confirmNewPassword) ||
      !currentPassword ||
      !newPassword ||
      !confirmNewPassword
    ) {
      return res.status(400).json({
        success: false,
        message: 'All password fields are required'
      })
    }

    if (
      currentPassword.length > 128 ||
      newPassword.length > 128 ||
      confirmNewPassword.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: 'Password cannot exceed 128 characters'
      })
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must contain at least 8 characters'
      })
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match'
      })
    }

    const user = await User.findById(req.user._id).select('+password')

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    const isCurrentPasswordCorrect = await user.comparePassword(currentPassword)

    if (!isCurrentPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      })
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      })
    }

    user.password = newPassword
    user.tokenVersion = (user.tokenVersion || 0) + 1

    await user.save()

    const token = generateToken(user)

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      token
    })
  } catch (error) {
    return sendServerError(res, 'Password change failed', error)
  }
}

module.exports = {
  registerUser,
  loginUser,
  getMyProfile,
  updateMyProfile,
  uploadProfilePhoto,
  changePassword,
  removeProfilePhoto
}
