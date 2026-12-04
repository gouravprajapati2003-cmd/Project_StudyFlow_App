const mongoose = require('mongoose')
const Schedule = require('../models/Schedule')

const categories = ['Study', 'Exercise', 'Break', 'Sleep', 'Personal', 'Other']

const repeats = ['Never', 'Daily', 'Weekly']

// Validate date format and actual calendar date
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

// Validate 24-hour time
const validTime = value =>
  typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)

// Get weekday
const weekday = value => new Date(`${value}T12:00:00`).getDay()

// Check whether an activity occurs on a particular date
const occursOn = (item, date) => {
  if (date < item.date) return false

  if (item.repeat === 'Daily') {
    return true
  }

  if (item.repeat === 'Weekly') {
    return weekday(item.date) === weekday(date)
  }

  return item.date === date
}

// Check overlapping time
const overlaps = (a, b) => a.startTime < b.endTime && a.endTime > b.startTime

// Validate activity data
const validatePayload = body => {
  const {
    title,
    category = 'Study',
    date,
    startTime,
    endTime,
    subject = '',
    repeat = 'Never',
    description = '',
    completed = false,
    completedDates = [],
    sourceTemplate = ''
  } = body

  if (typeof title !== 'string' || !title.trim() || title.trim().length > 80) {
    return 'Activity title is required and must be under 80 characters.'
  }

  if (!categories.includes(category)) {
    return 'Invalid activity category.'
  }

  if (!validDate(date)) {
    return 'Please provide a valid date in YYYY-MM-DD format.'
  }

  if (!validTime(startTime) || !validTime(endTime) || startTime >= endTime) {
    return 'Please provide valid start and end times. End time must be later.'
  }

  if (typeof subject !== 'string' || subject.length > 80) {
    return 'Subject must be under 80 characters.'
  }

  if (typeof description !== 'string' || description.length > 300) {
    return 'Description must be under 300 characters.'
  }

  if (!repeats.includes(repeat)) {
    return 'Invalid repeat option.'
  }

  if (
    typeof completed !== 'boolean' ||
    !Array.isArray(completedDates) ||
    !completedDates.every(validDate)
  ) {
    return 'Invalid completion information.'
  }

  if (typeof sourceTemplate !== 'string') {
    return 'Invalid template source.'
  }

  return null
}

// Check conflicts for the activity and recurring occurrences
const checkConflict = async (userId, candidate, excludeId = null) => {
  const query = { user: userId }

  if (excludeId) {
    query._id = { $ne: excludeId }
  }

  const existing = await Schedule.find(query).lean()

  // Check first occurrence and next 7 days
  for (let offset = 0; offset <= 7; offset++) {
    const dateObject = new Date(`${candidate.date}T12:00:00`)

    dateObject.setDate(dateObject.getDate() + offset)

    const date = [
      dateObject.getFullYear(),
      String(dateObject.getMonth() + 1).padStart(2, '0'),
      String(dateObject.getDate()).padStart(2, '0')
    ].join('-')

    if (!occursOn(candidate, date)) continue

    for (const item of existing) {
      if (occursOn(item, date) && overlaps(candidate, item)) {
        return item
      }
    }
  }

  return null
}

// GET ALL ACTIVITIES
exports.getSchedules = async (req, res) => {
  const schedules = await Schedule.find({
    user: req.user._id
  })
    .sort({ date: 1, startTime: 1 })
    .lean()

  res.status(200).json({
    success: true,
    count: schedules.length,
    schedules
  })
}

// CREATE ACTIVITY
exports.createSchedule = async (req, res) => {
  const error = validatePayload(req.body)

  if (error) {
    return res.status(400).json({
      success: false,
      message: error
    })
  }

  const payload = {
    title: req.body.title.trim(),
    category: req.body.category || 'Study',
    date: req.body.date,
    startTime: req.body.startTime,
    endTime: req.body.endTime,
    subject: (req.body.subject || '').trim(),
    repeat: req.body.repeat || 'Never',
    description: (req.body.description || '').trim(),
    completed: Boolean(req.body.completed),
    completedDates: req.body.completedDates || [],
    sourceTemplate: req.body.sourceTemplate || '',
    user: req.user._id
  }

  const conflict = await checkConflict(req.user._id, payload)

  if (conflict) {
    return res.status(409).json({
      success: false,
      message: `Time conflict with "${conflict.title}". Choose another time.`
    })
  }

  const schedule = await Schedule.create(payload)

  res.status(201).json({
    success: true,
    message: 'Activity created successfully.',
    schedule
  })
}

// UPDATE ACTIVITY
exports.updateSchedule = async (req, res) => {
  const { id } = req.params

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid activity ID.'
    })
  }

  const current = await Schedule.findOne({
    _id: id,
    user: req.user._id
  })

  if (!current) {
    return res.status(404).json({
      success: false,
      message: 'Activity not found.'
    })
  }

  const allowed = [
    'title',
    'category',
    'date',
    'startTime',
    'endTime',
    'subject',
    'repeat',
    'description',
    'completed',
    'completedDates',
    'sourceTemplate'
  ]

  const updates = {}

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key]
    }
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({
      success: false,
      message: 'Provide at least one field to update.'
    })
  }

  const candidate = {
    ...current.toObject(),
    ...updates
  }

  const error = validatePayload(candidate)

  if (error) {
    return res.status(400).json({
      success: false,
      message: error
    })
  }

  const conflict = await checkConflict(req.user._id, candidate, id)

  if (conflict) {
    return res.status(409).json({
      success: false,
      message: `Time conflict with "${conflict.title}". Choose another time.`
    })
  }

  Object.assign(current, updates)

  await current.save()

  res.status(200).json({
    success: true,
    message: 'Activity updated successfully.',
    schedule: current
  })
}

// DELETE ACTIVITY
exports.deleteSchedule = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid activity ID.'
    })
  }

  const schedule = await Schedule.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  })

  if (!schedule) {
    return res.status(404).json({
      success: false,
      message: 'Activity not found.'
    })
  }

  res.status(200).json({
    success: true,
    message: 'Activity deleted successfully.'
  })
}
