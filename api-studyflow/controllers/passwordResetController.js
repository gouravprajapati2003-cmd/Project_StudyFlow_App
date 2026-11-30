const crypto = require('crypto')

const User = require('../models/User')
const PasswordReset = require('../models/PasswordReset')

const sendEmail = require('../services/emailService')
const { sendOtp, verifyOtp } = require('../services/smsService')

// ========================================
// CONFIGURATION
// ========================================

const OTP_EXPIRY = 5 * 60 * 1000
const RESET_TOKEN_EXPIRY = 10 * 60 * 1000
const RESEND_COOLDOWN = 60 * 1000
const MAX_OTP_ATTEMPTS = 5

// ========================================
// HELPER FUNCTIONS
// ========================================

// Generate 6-character email OTP
// Guarantees uppercase, lowercase and number
const generateEmailOtp = () => {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const numbers = '0123456789'

  const allCharacters = uppercase + lowercase + numbers

  const otp = [
    uppercase[crypto.randomInt(uppercase.length)],
    lowercase[crypto.randomInt(lowercase.length)],
    numbers[crypto.randomInt(numbers.length)]
  ]

  for (let i = 0; i < 3; i++) {
    otp.push(allCharacters[crypto.randomInt(allCharacters.length)])
  }

  // Secure shuffle
  for (let i = otp.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1)
    ;[otp[i], otp[j]] = [otp[j], otp[i]]
  }

  return otp.join('')
}

// Hash OTP
const hashOtp = otp => {
  return crypto.createHash('sha256').update(otp).digest('hex')
}

// Hash reset token
const hashResetToken = token => {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// Generate secure reset token
const generateResetToken = () => {
  return crypto.randomBytes(32).toString('hex')
}

// Timing-safe hash comparison
const compareHashes = (submittedHash, storedHash) => {
  const submitted = Buffer.from(submittedHash, 'hex')
  const stored = Buffer.from(storedHash, 'hex')

  return (
    submitted.length === stored.length &&
    crypto.timingSafeEqual(submitted, stored)
  )
}

// Generate reset token after OTP verification
const createResetToken = async resetRecord => {
  const resetToken = generateResetToken()

  resetRecord.otpHash = undefined
  resetRecord.otpExpiresAt = undefined
  resetRecord.otpAttempts = 0

  resetRecord.otpVerified = true
  resetRecord.verifiedAt = new Date()

  resetRecord.resetTokenHash = hashResetToken(resetToken)
  resetRecord.resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY)

  await resetRecord.save()

  return resetToken
}

// Find or create reset record
const getResetRecord = async userId => {
  let record = await PasswordReset.findOne({ userId })

  if (!record) {
    record = new PasswordReset({ userId })
  }

  return record
}

// Check resend cooldown
const checkResendCooldown = record => {
  if (!record?.lastSentAt) return false

  return Date.now() - record.lastSentAt.getTime() < RESEND_COOLDOWN
}

// Invalidate pending OTP
const invalidateOtp = async record => {
  record.otpHash = undefined
  record.otpExpiresAt = undefined
  record.otpAttempts = 0
  record.lastSentAt = undefined
  record.otpVerified = false
  record.verifiedAt = undefined
  record.resetTokenHash = undefined
  record.resetTokenExpiresAt = undefined

  await record.save()
}

// ========================================
// 1. SEND EMAIL OTP
// ========================================

const sendEmailResetOtp = async (req, res) => {
  try {
    const { email } = req.body

    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      })
    }

    const normalizedEmail = email.toLowerCase().trim()

    const user = await User.findOne({
      email: normalizedEmail,
      status: 'Active'
    })

    // Prevent account enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists, an OTP will be sent'
      })
    }

    const record = await getResetRecord(user._id)

    if (checkResendCooldown(record)) {
      return res.status(429).json({
        success: false,
        message: 'Please wait before requesting another OTP'
      })
    }

    const otp = generateEmailOtp()

    record.channel = 'Email'
    record.otpHash = hashOtp(otp)
    record.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY)
    record.otpAttempts = 0
    record.lastSentAt = new Date()

    record.otpVerified = false
    record.verifiedAt = undefined

    record.resetTokenHash = undefined
    record.resetTokenExpiresAt = undefined

    await record.save()

    try {
      await sendEmail({
        to: user.email,
        subject: 'StudyFlow Password Reset OTP',

        text: `Your StudyFlow password reset OTP is ${otp}. It is valid for 5 minutes. Do not share this code.`,

        html: `
          <div style="font-family:Arial,sans-serif;padding:25px">
            <h2 style="color:#176B68">StudyFlow Password Reset</h2>

            <p>Your verification code is:</p>

            <h1 style="letter-spacing:8px;color:#176B68">
              ${otp}
            </h1>

            <p>This OTP is valid for 5 minutes.</p>
            <p>Do not share this code with anyone.</p>
          </div>
        `
      })
    } catch (emailError) {
      await invalidateOtp(record)
      throw emailError
    }

    return res.status(200).json({
      success: true,
      message: 'If an account exists, an OTP will be sent'
    })
  } catch (error) {
    console.error('Send Email Reset OTP:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to send OTP'
    })
  }
}

// ========================================
// 2. VERIFY EMAIL OTP
// ========================================

const verifyEmailResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body

    if (
      typeof email !== 'string' ||
      typeof otp !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !/^[A-Za-z0-9]{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and 6-character OTP are required'
      })
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      status: 'Active'
    })

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      })
    }

    const record = await PasswordReset.findOne({
      userId: user._id,
      channel: 'Email',
      otpVerified: false
    }).select('+otpHash')

    if (!record || !record.otpHash || !record.otpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      })
    }

    const now = new Date()

    if (record.otpExpiresAt.getTime() <= now.getTime()) {
      await invalidateOtp(record)

      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please request a new OTP'
      })
    }

    if (record.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: 'Maximum attempts exceeded. Request a new OTP'
      })
    }

    const submittedHash = hashOtp(otp)
    const isValid = compareHashes(submittedHash, record.otpHash)

    // Wrong OTP: atomic attempt increment
    if (!isValid) {
      const updatedRecord = await PasswordReset.findOneAndUpdate(
        {
          _id: record._id,
          otpVerified: false,
          otpExpiresAt: { $gt: now },
          otpAttempts: { $lt: MAX_OTP_ATTEMPTS }
        },
        {
          $inc: { otpAttempts: 1 }
        },
        {
          new: true
        }
      )

      if (!updatedRecord) {
        return res.status(429).json({
          success: false,
          message: 'Maximum attempts exceeded. Request a new OTP'
        })
      }

      return res
        .status(updatedRecord.otpAttempts >= MAX_OTP_ATTEMPTS ? 429 : 400)
        .json({
          success: false,
          message: 'Incorrect OTP',
          remainingAttempts: Math.max(
            0,
            MAX_OTP_ATTEMPTS - updatedRecord.otpAttempts
          )
        })
    }

    // Correct OTP: atomically verify and create one reset token
    const resetToken = generateResetToken()

    const verifiedRecord = await PasswordReset.findOneAndUpdate(
      {
        _id: record._id,
        channel: 'Email',
        otpVerified: false,
        otpHash: record.otpHash,
        otpExpiresAt: { $gt: now },
        otpAttempts: { $lt: MAX_OTP_ATTEMPTS }
      },
      {
        $set: {
          otpVerified: true,
          verifiedAt: now,
          resetTokenHash: hashResetToken(resetToken),
          resetTokenExpiresAt: new Date(now.getTime() + RESET_TOKEN_EXPIRY),
          otpAttempts: 0
        },
        $unset: {
          otpHash: 1,
          otpExpiresAt: 1
        }
      },
      {
        new: true
      }
    )

    if (!verifiedRecord) {
      return res.status(400).json({
        success: false,
        message: 'OTP already used or expired. Please request a new OTP'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Email OTP verified successfully',
      resetToken
    })
  } catch (error) {
    console.error('Verify Email Reset OTP:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to verify OTP'
    })
  }
}

// ========================================
// 3. SEND MOBILE OTP
// ========================================

const sendMobileResetOtp = async (req, res) => {
  try {
    const { mobileNumber } = req.body

    if (
      typeof mobileNumber !== 'string' ||
      !/^\+[1-9]\d{7,14}$/.test(mobileNumber)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid mobile number with country code'
      })
    }

    const user = await User.findOne({
      mobileNumber,
      mobileNumberVerified: true,
      status: 'Active'
    })

    // Prevent account enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If a verified account exists, an OTP will be sent'
      })
    }

    const record = await getResetRecord(user._id)

    if (checkResendCooldown(record)) {
      return res.status(429).json({
        success: false,
        message: 'Please wait before requesting another OTP'
      })
    }

    // Prepare database record first
    record.channel = 'Mobile'
    record.otpHash = undefined
    record.otpExpiresAt = undefined
    record.otpAttempts = 0
    record.lastSentAt = new Date()

    record.otpVerified = false
    record.verifiedAt = undefined

    record.resetTokenHash = undefined
    record.resetTokenExpiresAt = undefined

    await record.save()

    try {
      // Twilio sends and manages numeric OTP
      await sendOtp(mobileNumber)
    } catch (smsError) {
      await invalidateOtp(record)
      throw smsError
    }

    return res.status(200).json({
      success: true,
      message: 'If a verified account exists, an OTP will be sent'
    })
  } catch (error) {
    console.error('Send Mobile Reset OTP:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to send mobile OTP'
    })
  }
}

// ========================================
// 4. VERIFY MOBILE OTP
// ========================================

const verifyMobileResetOtp = async (req, res) => {
  try {
    const { mobileNumber, otp } = req.body

    if (
      typeof mobileNumber !== 'string' ||
      !/^\+[1-9]\d{7,14}$/.test(mobileNumber) ||
      typeof otp !== 'string' ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid mobile number and 6-digit OTP are required'
      })
    }

    const user = await User.findOne({
      mobileNumber,
      mobileNumberVerified: true,
      status: 'Active'
    })

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      })
    }

    const now = new Date()

    // Atomically reserve one verification attempt
    const record = await PasswordReset.findOneAndUpdate(
      {
        userId: user._id,
        channel: 'Mobile',
        otpVerified: false,
        lastSentAt: { $gt: new Date(now.getTime() - OTP_EXPIRY) },
        otpAttempts: { $lt: MAX_OTP_ATTEMPTS }
      },
      {
        $inc: { otpAttempts: 1 }
      },
      {
        new: true
      }
    )

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired, already used, or maximum attempts exceeded'
      })
    }

    // Twilio verifies OTP
    const isValid = await verifyOtp(mobileNumber, otp)

    if (!isValid) {
      return res
        .status(record.otpAttempts >= MAX_OTP_ATTEMPTS ? 429 : 400)
        .json({
          success: false,
          message:
            record.otpAttempts >= MAX_OTP_ATTEMPTS
              ? 'Maximum attempts exceeded. Request a new OTP'
              : 'Incorrect or expired OTP',
          remainingAttempts: Math.max(0, MAX_OTP_ATTEMPTS - record.otpAttempts)
        })
    }

    // Correct OTP: atomically issue only one reset token
    const resetToken = generateResetToken()

    const verifiedRecord = await PasswordReset.findOneAndUpdate(
      {
        _id: record._id,
        channel: 'Mobile',
        otpVerified: false,
        otpAttempts: {
          $gte: record.otpAttempts
        },
        lastSentAt: {
          $gt: new Date(Date.now() - OTP_EXPIRY)
        }
      },
      {
        $set: {
          otpVerified: true,
          verifiedAt: new Date(),
          resetTokenHash: hashResetToken(resetToken),
          resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_EXPIRY)
        }
      },
      {
        new: true
      }
    )

    if (!verifiedRecord) {
      return res.status(400).json({
        success: false,
        message: 'OTP already used or expired. Please request a new OTP'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Mobile OTP verified successfully',
      resetToken
    })
  } catch (error) {
    console.error('Verify Mobile Reset OTP:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to verify mobile OTP'
    })
  }
}

// ========================================
// 5. RESET PASSWORD
// EMAIL + MOBILE
// ========================================

const resetPassword = async (req, res) => {
  let claimedRecord = null
  let passwordSaved = false

  try {
    const { email, mobileNumber, resetToken, newPassword, confirmPassword } =
      req.body

    // Validate input types
    if (
      (email !== undefined && typeof email !== 'string') ||
      (mobileNumber !== undefined && typeof mobileNumber !== 'string') ||
      typeof resetToken !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid input.'
      })
    }

    // Exactly one identity is required
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : ''

    const normalizedMobile =
      typeof mobileNumber === 'string' ? mobileNumber.trim() : ''

    const hasEmail = normalizedEmail.length > 0
    const hasMobile = normalizedMobile.length > 0

    if (hasEmail === hasMobile) {
      return res.status(400).json({
        success: false,
        message: 'Provide either email or mobile number.'
      })
    }

    // Validate reset token
    if (!/^[a-fA-F0-9]{64}$/.test(resetToken)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.'
      })
    }

    // Validate password
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.'
      })
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      })
    }

    // Find active user
    const userQuery = hasEmail
      ? {
          email: normalizedEmail,
          status: 'Active'
        }
      : {
          mobileNumber: normalizedMobile,
          mobileNumberVerified: true,
          status: 'Active'
        }

    const user = await User.findOne(userQuery)

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.'
      })
    }

    const tokenHash = hashResetToken(resetToken)
    const now = new Date()

    // Find verified reset record
    const record = await PasswordReset.findOne({
      userId: user._id,
      channel: hasEmail ? 'Email' : 'Mobile',
      otpVerified: true,
      resetTokenExpiresAt: { $gt: now }
    }).select('+resetTokenHash')

    if (!record || !record.resetTokenHash) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.'
      })
    }

    // Timing-safe token comparison
    if (!compareHashes(record.resetTokenHash, tokenHash)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.'
      })
    }

    // Atomically claim the reset token.
    // Only one simultaneous request can claim this token.
    const claimed = await PasswordReset.findOneAndUpdate(
      {
        _id: record._id,
        userId: user._id,
        channel: record.channel,
        otpVerified: true,
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: now },
        $or: [
          { resetProcessingUntil: { $exists: false } },
          { resetProcessingUntil: null },
          { resetProcessingUntil: { $lte: now } }
        ]
      },
      {
        $set: {
          resetProcessingUntil: record.resetTokenExpiresAt
        }
      },
      {
        new: true
      }
    )

    if (!claimed) {
      return res.status(409).json({
        success: false,
        message:
          'Password reset is already being processed or the token has expired.'
      })
    }

    claimedRecord = claimed

    // Update password.
    // user.save() triggers the User model's bcrypt pre-save hook.
    user.password = newPassword
    user.tokenVersion = (user.tokenVersion || 0) + 1

    await user.save()
    passwordSaved = true

    // Delete the used reset record
    await PasswordReset.deleteOne({
      _id: claimed._id,
      resetTokenHash: tokenHash
    })

    return res.status(200).json({
      success: true,
      message:
        'Password reset successfully. Please login with your new password.'
    })
  } catch (error) {
    console.error('Reset password error:', error.message)

    // If password was not saved, release the processing lock
    // so the user can retry with the same valid token.
    if (claimedRecord && !passwordSaved) {
      try {
        await PasswordReset.updateOne(
          {
            _id: claimedRecord._id
          },
          {
            $unset: {
              resetProcessingUntil: 1
            }
          }
        )
      } catch (releaseError) {
        console.error('Reset lock release failed:', releaseError.message)
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to reset password. Please try again.'
    })
  }
}

module.exports = {
  sendEmailResetOtp,
  verifyEmailResetOtp,
  sendMobileResetOtp,
  verifyMobileResetOtp,
  resetPassword
}
