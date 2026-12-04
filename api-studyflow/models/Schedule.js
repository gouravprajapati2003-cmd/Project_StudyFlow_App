const mongoose = require('mongoose')

const scheduleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },

    category: {
      type: String,
      enum: ['Study', 'Exercise', 'Break', 'Sleep', 'Personal', 'Other'],
      default: 'Study'
    },

    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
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

    subject: {
      type: String,
      trim: true,
      maxlength: 80,
      default: ''
    },

    repeat: {
      type: String,
      enum: ['Never', 'Daily', 'Weekly'],
      default: 'Never'
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ''
    },

    completed: {
      type: Boolean,
      default: false
    },

    completedDates: {
      type: [String],
      default: []
    },

    sourceTemplate: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
)

scheduleSchema.index({ user: 1, date: 1, startTime: 1 })

module.exports = mongoose.model('Schedule', scheduleSchema)
