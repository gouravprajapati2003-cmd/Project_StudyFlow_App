const mongoose = require('mongoose')

const subjectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },

    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 20
    },

    teacher: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'Not Assigned'
    },

    totalChapters: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Total chapters must be an integer'
      }
    },

    completedChapters: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Completed chapters must be an integer'
      }
    },

    color: {
      type: String,
      default: '#E97860',
      match: /^#[0-9A-Fa-f]{6}$/
    }
  },
  {
    timestamps: true
  }
)

// A user cannot create duplicate subject codes.
subjectSchema.index({ user: 1, code: 1 }, { unique: true })

// Completed chapters cannot exceed total chapters.
subjectSchema.pre('validate', function () {
  if (this.completedChapters > this.totalChapters) {
    this.invalidate(
      'completedChapters',
      'Completed chapters cannot exceed total chapters'
    )
  }
})

module.exports = mongoose.model('Subject', subjectSchema)
