const mongoose = require('mongoose')

const passwordResetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    channel: {
      type: String,
      enum: ['Email', 'Mobile'],
      required: true
    },

    // Email OTP hash (SMS OTP is managed by Twilio)
    otpHash: {
      type: String,
      select: false,
      default: undefined
    },

    otpExpiresAt: {
      type: Date,
      default: undefined
    },

    otpAttempts: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'OTP attempts must be an integer'
      }
    },

    lastSentAt: {
      type: Date,
      default: undefined
    },

    otpVerified: {
      type: Boolean,
      default: false
    },

    verifiedAt: {
      type: Date,
      default: undefined
    },

    // Hashed password reset token
    resetTokenHash: {
      type: String,
      select: false,
      default: undefined
    },

    resetTokenExpiresAt: {
      type: Date,
      default: undefined
    },

    // Prevent simultaneous password reset requests
    resetProcessingUntil: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    strict: true
  }
)

// One password reset record per user
passwordResetSchema.index({ userId: 1 }, { unique: true })

// Support expiry-based queries
passwordResetSchema.index({
  otpExpiresAt: 1
})

passwordResetSchema.index({
  resetTokenExpiresAt: 1
})

module.exports = mongoose.model('PasswordReset', passwordResetSchema)
