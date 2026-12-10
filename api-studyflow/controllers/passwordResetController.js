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
const MAX_PASSWORD_BYTES = 72

const GENERIC_EMAIL_MESSAGE = 'OTP will be sent on your Email Id'

const GENERIC_MOBILE_MESSAGE = 'OTP will be sent on your Mobile Number'

// ========================================
// HELPER FUNCTIONS
// ========================================

const isValidEmail = email => {
  return (
    typeof email === 'string' &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  )
}

const isValidMobile = mobileNumber => {
  return (
    typeof mobileNumber === 'string' && /^\+[1-9]\d{7,14}$/.test(mobileNumber)
  )
}

const isValidPassword = password => {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES
  )
}

// Generate 6-character email OTP.
// Guarantees uppercase, lowercase and number.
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

  // Cryptographically secure shuffle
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
  if (
    typeof submittedHash !== 'string' ||
    typeof storedHash !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(submittedHash) ||
    !/^[a-f0-9]{64}$/i.test(storedHash)
  ) {
    return false
  }

  const submitted = Buffer.from(submittedHash, 'hex')
  const stored = Buffer.from(storedHash, 'hex')

  return (
    submitted.length === stored.length &&
    crypto.timingSafeEqual(submitted, stored)
  )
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

  return Date.now() - new Date(record.lastSentAt).getTime() < RESEND_COOLDOWN
}

// Invalidate pending OTP and reset token
const invalidateOtp = async record => {
  record.otpHash = undefined
  record.otpExpiresAt = undefined
  record.otpAttempts = 0
  record.lastSentAt = undefined

  record.otpVerified = false
  record.verifiedAt = undefined

  record.resetTokenHash = undefined
  record.resetTokenExpiresAt = undefined
  record.resetProcessingUntil = undefined

  await record.save()
}

// ========================================
// 1. SEND EMAIL OTP
// ========================================

const sendEmailResetOtp = async (req, res) => {
  try {
    const { email } = req.body || {}

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const user = await User.findOne({
      email: normalizedEmail,
      status: 'Active'
    })

    // Prevent account enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: GENERIC_EMAIL_MESSAGE
      })
    }

    const record = await getResetRecord(user._id)

    // Return the same public response during cooldown
    if (checkResendCooldown(record)) {
      return res.status(200).json({
        success: true,
        message: GENERIC_EMAIL_MESSAGE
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
    record.resetProcessingUntil = undefined

    await record.save()

    try {
      await sendEmail({
        to: user.email,
        subject: 'StudyFlow Password Reset OTP',

        text: `Your StudyFlow password reset OTP is ${otp}. It is valid for 5 minutes. Do not share this code.`,

        html: `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>StudyFlow Password Reset</title>
  </head>

  <body style="margin:0;padding:0;background-color:#f5f7fa;font-family:Arial,Helvetica,sans-serif;">

    <table width="100%" cellpadding="0" cellspacing="0" border="0"
      style="background-color:#f5f7fa;padding:35px 15px;">

      <tr>
        <td align="center">

          <table width="100%" cellpadding="0" cellspacing="0" border="0"
            style="max-width:520px;background:#ffffff;border-radius:14px;overflow:hidden;">

            <!-- Header -->
            <tr>
              <td align="center" style="padding:30px 20px 22px;">

                <h1 style="margin:0;font-size:30px;font-weight:800;color:#E97860;">
                  StudyFlow
                </h1>

                <p style="margin:7px 0 0;color:#64748b;font-size:13px;">
                  Your Smart StudyFlow 
                </p>

              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:10px 30px 30px;">

                <h2 style="margin:0 0 15px;text-align:center;color:#1e293b;font-size:23px;">
                  Reset Your Password
                </h2>

                <p style="margin:0 0 25px;text-align:center;color:#64748b;font-size:14px;line-height:1.7;">
                  We received a request to reset your StudyFlow account password.
                  Use the verification code below to continue.
                </p>

                <!-- OTP Box -->
                <table width="100%" cellpadding="0" cellspacing="0"
                  style="background:#fff5f2;border:1px solid #f8d8d0;border-radius:12px;">

                  <tr>
                    <td align="center" style="padding:22px 15px;">

                      <p style="margin:0 0 12px;color:#64748b;font-size:12px;font-weight:bold;letter-spacing:1.5px;">
                        YOUR VERIFICATION CODE
                      </p>

                      <h1 style="margin:0;color:#E97860;font-size:34px;letter-spacing:9px;font-weight:800;">
                        ${otp}
                      </h1>

                    </td>
                  </tr>

                </table>

                <p style="margin:22px 0 8px;text-align:center;color:#475569;font-size:13px;">
                  This verification code expires in <strong>5 minutes</strong>.
                </p>

                <p style="margin:0;text-align:center;color:#64748b;font-size:13px;line-height:1.6;">
                  For your security, never share this code with anyone.
                </p>

                <!-- Security Notice -->
                <table width="100%" cellpadding="0" cellspacing="0"
                  style="margin-top:25px;background:#f8fafc;border-radius:8px;">

                  <tr>
                    <td style="padding:15px;">

                      <p style="margin:0;color:#64748b;font-size:12px;line-height:1.7;">
                        <strong style="color:#334155;">Didn't request this?</strong><br/>
                        You can safely ignore this email. Your account password will remain unchanged.
                      </p>

                    </td>
                  </tr>

                </table>

              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td align="center"
                style="padding:20px;background:#f8fafc;border-top:1px solid #edf0f4;">

                <p style="margin:0;color:#64748b;font-size:12px;">
                  © ${new Date().getFullYear()} StudyFlow. All rights reserved.
                </p>

                <p style="margin:7px 0 0;color:#94a3b8;font-size:11px;">
                  Your Smart StudyFlow
                </p>

              </td>
            </tr>

          </table>

        </td>
      </tr>
    </table>

  </body>
  </html>
`
      })
    } catch (emailError) {
      await invalidateOtp(record)
      throw emailError
    }

    return res.status(200).json({
      success: true,
      message: GENERIC_EMAIL_MESSAGE
    })
  } catch (error) {
    console.error('Send Email Reset OTP failed')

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
    const { email, otp } = req.body || {}

    if (
      !isValidEmail(email) ||
      typeof otp !== 'string' ||
      !/^[A-Za-z0-9]{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and 6-character OTP are required'
      })
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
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

    // Wrong OTP: atomic attempt increment.
    // Match the original hash to avoid incrementing a newly issued OTP.
    if (!isValid) {
      const updatedRecord = await PasswordReset.findOneAndUpdate(
        {
          _id: record._id,
          otpVerified: false,
          otpHash: record.otpHash,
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
        return res.status(400).json({
          success: false,
          message: 'OTP expired or already used. Request a new OTP'
        })
      }

      return res
        .status(updatedRecord.otpAttempts >= MAX_OTP_ATTEMPTS ? 429 : 400)
        .json({
          success: false,
          message:
            updatedRecord.otpAttempts >= MAX_OTP_ATTEMPTS
              ? 'Maximum attempts exceeded. Request a new OTP'
              : 'Incorrect OTP',
          remainingAttempts: Math.max(
            0,
            MAX_OTP_ATTEMPTS - updatedRecord.otpAttempts
          )
        })
    }

    // Correct OTP: generate one reset token.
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
    console.error('Verify Email Reset OTP failed')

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
    const { mobileNumber } = req.body || {}

    if (!isValidMobile(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid mobile number with country code'
      })
    }

    const user = await User.findOne({
      mobileNumber,
      //mobileNumberVerified: true,
      status: 'Active'
    })

    // Prevent account enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: GENERIC_MOBILE_MESSAGE
      })
    }

    const record = await getResetRecord(user._id)

    if (checkResendCooldown(record)) {
      return res.status(200).json({
        success: true,
        message: GENERIC_MOBILE_MESSAGE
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
    record.resetProcessingUntil = undefined

    await record.save()

    try {
      await sendOtp(mobileNumber)
    } catch (smsError) {
      await invalidateOtp(record)
      throw smsError
    }

    return res.status(200).json({
      success: true,
      message: GENERIC_MOBILE_MESSAGE
    })
  } catch (error) {
  console.error('Send Mobile Reset OTP failed:', error.message)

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
    const { mobileNumber, otp } = req.body || {}

    if (
      !isValidMobile(mobileNumber) ||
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

    // Twilio verifies and manages the numeric OTP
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

    const verificationTime = new Date()
    const resetToken = generateResetToken()

    // Atomically issue only one reset token.
    const verifiedRecord = await PasswordReset.findOneAndUpdate(
      {
        _id: record._id,
        channel: 'Mobile',
        otpVerified: false,
        otpAttempts: record.otpAttempts,
        lastSentAt: { $gt: new Date(Date.now() - OTP_EXPIRY) }
      },
      {
        $set: {
          otpVerified: true,
          verifiedAt: verificationTime,
          resetTokenHash: hashResetToken(resetToken),
          resetTokenExpiresAt: new Date(
            verificationTime.getTime() + RESET_TOKEN_EXPIRY
          )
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
    console.error('Verify Mobile Reset OTP failed')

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
      req.body || {}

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

    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : ''

    const normalizedMobile =
      typeof mobileNumber === 'string' ? mobileNumber.trim() : ''

    const hasEmail = normalizedEmail.length > 0
    const hasMobile = normalizedMobile.length > 0

    // Exactly one identity is required
    if (hasEmail === hasMobile) {
      return res.status(400).json({
        success: false,
        message: 'Provide either email or mobile number.'
      })
    }

    if (
      (hasEmail && !isValidEmail(normalizedEmail)) ||
      (hasMobile && !isValidMobile(normalizedMobile))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid email or mobile number.'
      })
    }

    // Validate reset token
    if (!/^[a-fA-F0-9]{64}$/.test(resetToken)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.'
      })
    }

    // Validate password and bcrypt byte limit
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message:
          'Password must be at least 8 characters and cannot exceed 72 UTF-8 bytes.'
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
    if (!compareHashes(tokenHash, record.resetTokenHash)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.'
      })
    }

    // Atomically claim reset token.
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
    // User.save() triggers bcrypt pre-save hook.
    user.password = newPassword
    user.tokenVersion = (user.tokenVersion || 0) + 1

    await user.save()

    passwordSaved = true

    // Delete used reset record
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
    console.error('Reset password failed')

    // If password was not saved, release processing lock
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
        console.error('Reset lock release failed')
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to reset password. Please try again.'
    })
  }
}

// ========================================
// EXPORTS
// ========================================

module.exports = {
  sendEmailResetOtp,
  verifyEmailResetOtp,
  sendMobileResetOtp,
  verifyMobileResetOtp,
  resetPassword
}
