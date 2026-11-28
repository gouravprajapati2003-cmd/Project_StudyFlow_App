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
      trim: true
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
      default: 0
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
      default: ''
    },

    course: {
      type: String,
      trim: true,
      default: ''
    },

    className: {
      type: String,
      trim: true,
      default: ''
    },

    semester: {
      type: String,
      trim: true,
      default: ''
    },

    academicYear: {
      type: String,
      trim: true,
      default: ''
    },

    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active'
    }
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
