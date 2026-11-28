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
      select: false
    },

    otpExpiresAt: Date,

    otpAttempts: {
      type: Number,
      default: 0
    },

    lastSentAt: Date,

    otpVerified: {
      type: Boolean,
      default: false
    },

    verifiedAt: Date,

    resetTokenHash: {
      type: String,
      select: false
    },

    resetTokenExpiresAt: Date,
    
    resetProcessingUntil: {
      type: Date,
      default: undefined
    }
  },
  {
    timestamps: true
  }
)

passwordResetSchema.index({ userId: 1 }, { unique: true })

module.exports = mongoose.model('PasswordReset', passwordResetSchema)
