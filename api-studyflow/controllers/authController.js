const User = require('../models/User')
const generateToken = require('../utils/generateToken')
const cloudinary = require('../config/cloudinary')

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

    if (!firstName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'First name, email and password are required'
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters'
      })
    }

    const normalizedEmail = email.toLowerCase().trim()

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
      lastName: lastName?.trim() || '',
      email: normalizedEmail,
      mobileNumber: mobileNumber?.trim() || '',
      password,
      educationType
    })

    const token = generateToken(user)

    res.status(201).json({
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

    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    })
  }
}

// LOGIN STUDENT
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      })
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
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

    res.status(200).json({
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
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    })
  }
}

// GET STUDENT PROFILE
const getMyProfile = async (req, res) => {
  try {
    const user = req.user

    res.status(200).json({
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
    res.status(500).json({
      success: false,
      message: 'Unable to fetch profile'
    })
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

    const updateFields = {}

    if (firstName !== undefined) {
      if (!firstName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'First name cannot be empty'
        })
      }

      updateFields.firstName = firstName.trim()
    }

    if (lastName !== undefined) {
      updateFields.lastName = lastName.trim()
    }

    if (mobileNumber !== undefined) {
      updateFields.mobileNumber = mobileNumber.trim()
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

    if (institution !== undefined) {
      updateFields.institution = institution.trim()
    }

    if (course !== undefined) {
      updateFields.course = course.trim()
    }

    if (className !== undefined) {
      updateFields.className = className.trim()
    }

    if (semester !== undefined) {
      updateFields.semester = semester.trim()
    }

    if (academicYear !== undefined) {
      updateFields.academicYear = academicYear.trim()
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

    res.status(200).json({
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
    res.status(error.name === 'ValidationError' ? 400 : 500).json({
      success: false,
      message: 'Profile update failed',
      error: error.message
    })
  }
}

// UPLOAD PROFILE PHOTO
const uploadProfilePhoto = async (req, res) => {
  let uploadedPublicId = ''

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a profile image'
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
          resource_type: 'image'
        },
        (error, result) => {
          if (error) return reject(error)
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

    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId)
      } catch (deleteError) {
        console.error('Old profile photo deletion failed:', deleteError.message)
      }
    }

    res.status(200).json({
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

    res.status(500).json({
      success: false,
      message: 'Profile photo upload failed',
      error: error.message
    })
  }
}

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

    // Database se photo details remove karo
    user.profilePhoto = ''
    user.profilePhotoPublicId = ''

    await user.save()

    // Cloudinary se old image delete karo
    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId)
      } catch (error) {
        console.error('Cloudinary photo deletion failed:', error.message)
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Profile photo removed successfully',
      profilePhoto: ''
    })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to remove profile photo',
      error: error.message
    })
  }
}

// CHANGE STUDENT PASSWORD
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: 'All password fields are required'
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

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      token
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Password change failed'
    })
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
