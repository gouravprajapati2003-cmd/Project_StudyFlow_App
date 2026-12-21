const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50
    },

    lastName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: ''
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address'
      ]
    },

    mobileNumber: {
      type: String,
      trim: true,
      default: ''
    },

    mobileNumberVerified: {
      type: Boolean,
      default: false
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },

    profilePhoto: {
      type: String,
      default: ''
    },

    profilePhotoPublicId: {
      type: String,
      default: ''
    },

    tokenVersion: {
      type: Number,
      default: 0,
      min: 0
    },

    educationType: {
      type: String,
      enum: [
        'School',
        'College',
        'University',
        'Coaching',
        'Competitive Exam',
        'Self Study'
      ],
      default: 'Self Study'
    },

    institution: {
      type: String,
      trim: true,
      default: '',
      maxlength: 150
    },

    course: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100
    },

    className: {
      type: String,
      trim: true,
      default: '',
      maxlength: 50
    },

    semester: {
      type: String,
      trim: true,
      default: '',
      maxlength: 50
    },

    academicYear: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30
    },

    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active'
    },
    pushTokens: [
      {
        token: {
          type: String,
          required: true
        },
        platform: {
          type: String,
          enum: ['android', 'ios'],
          default: 'android'
        },
        deviceName: {
          type: String,
          default: ''
        },
        createdAt: {
          type: Date,
          default: Date.now
        }
      }
    ]
  },
  {
    timestamps: true
  }
)

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return

  this.password = await bcrypt.hash(this.password, 12)
})

// Compare password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password)
}

module.exports = mongoose.model('User', userSchema)
