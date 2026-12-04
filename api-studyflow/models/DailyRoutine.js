const mongoose = require('mongoose')

const dailyRoutineSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    title: {
      type: String,
      required: [true, 'Routine name is required'],
      trim: true,
      maxlength: 70
    },

    category: {
      type: String,
      required: true,
      enum: [
        'Morning',
        'Study',
        'Health',
        'Meals',
        'Break',
        'Personal',
        'Sleep'
      ]
    },

    startTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/
    },

    endTime: {
      type: String,
      required: true,
      match: /^(?:[01]\d|2[0-3]):[0-5]\d$/
    },

    days: {
      type: [
        {
          type: Number,
          min: 0,
          max: 6
        }
      ],
      required: true,
      validate: {
        validator: days =>
          Array.isArray(days) &&
          days.length > 0 &&
          new Set(days).size === days.length,
        message: 'Select at least one unique routine day'
      }
    },

    description: {
      type: String,
      trim: true,
      maxlength: 180,
      default: ''
    },

    completedDates: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
)

dailyRoutineSchema.index({ user: 1, startTime: 1 })

module.exports = mongoose.model('DailyRoutine', dailyRoutineSchema)
