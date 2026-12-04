const mongoose = require('mongoose')
const DailyRoutine = require('../models/DailyRoutine')

const CATEGORIES = [
  'Morning',
  'Study',
  'Health',
  'Meals',
  'Break',
  'Personal',
  'Sleep'
]

const timeToMinutes = time => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const isValidTime = time =>
  typeof time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)

const isValidDate = value => {
  if (typeof value !== 'string') return false

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const date = new Date(`${value}T00:00:00.000Z`)

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}

const validateRoutine = body => {
  const {
    title,
    category,
    startTime,
    endTime,
    days,
    description,
    completedDates
  } = body

  if (typeof title !== 'string' || !title.trim() || title.trim().length > 70) {
    return 'Routine title is required and must not exceed 70 characters.'
  }

  if (!CATEGORIES.includes(category)) {
    return 'Please select a valid routine category.'
  }

  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return 'Please provide valid start and end times.'
  }

  if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
    return 'End time must be later than start time.'
  }

  if (
    !Array.isArray(days) ||
    days.length === 0 ||
    days.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
    new Set(days).size !== days.length
  ) {
    return 'Select at least one valid and unique routine day.'
  }

  if (
    description !== undefined &&
    (typeof description !== 'string' || description.length > 180)
  ) {
    return 'Description cannot exceed 180 characters.'
  }

  if (
    completedDates !== undefined &&
    (!Array.isArray(completedDates) ||
      completedDates.some(date => !isValidDate(date)) ||
      new Set(completedDates).size !== completedDates.length)
  ) {
    return 'Invalid completion dates.'
  }

  return null
}

const checkConflict = async (userId, candidate, excludeId = null) => {
  const existingRoutines = await DailyRoutine.find({
    user: userId,
    ...(excludeId ? { _id: { $ne: excludeId } } : {})
  }).select('title startTime endTime days')

  const candidateStart = timeToMinutes(candidate.startTime)
  const candidateEnd = timeToMinutes(candidate.endTime)

  for (const routine of existingRoutines) {
    const sharesDay = routine.days.some(day => candidate.days.includes(day))

    if (!sharesDay) continue

    const existingStart = timeToMinutes(routine.startTime)
    const existingEnd = timeToMinutes(routine.endTime)

    const overlaps =
      candidateStart < existingEnd && candidateEnd > existingStart

    if (overlaps) {
      return routine
    }
  }

  return null
}

// GET ALL ROUTINES
exports.getDailyRoutines = async (req, res) => {
  try {
    const routines = await DailyRoutine.find({
      user: req.user._id
    }).sort({ startTime: 1 })

    res.status(200).json({
      success: true,
      count: routines.length,
      routines
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily routines.',
      error: error.message
    })
  }
}

// CREATE ROUTINE
exports.createDailyRoutine = async (req, res) => {
  try {
    const validationError = validateRoutine(req.body)

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      })
    }

    const conflict = await checkConflict(req.user._id, req.body)

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `"${conflict.title}" already exists during this time on a selected day.`,
        conflict: {
          id: conflict._id,
          title: conflict.title
        }
      })
    }

    const routine = await DailyRoutine.create({
      user: req.user._id,
      title: req.body.title.trim(),
      category: req.body.category,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      days: req.body.days,
      description: req.body.description || '',
      completedDates: req.body.completedDates || []
    })

    res.status(201).json({
      success: true,
      message: 'Daily routine created successfully.',
      routine
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create daily routine.',
      error: error.message
    })
  }
}

// UPDATE ROUTINE
exports.updateDailyRoutine = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid routine ID.'
      })
    }

    const routine = await DailyRoutine.findOne({
      _id: id,
      user: req.user._id
    })

    if (!routine) {
      return res.status(404).json({
        success: false,
        message: 'Routine not found.'
      })
    }

    const allowedFields = [
      'title',
      'category',
      'startTime',
      'endTime',
      'days',
      'description',
      'completedDates'
    ]

    const updates = {}

    allowedFields.forEach(field => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field]
      }
    })

    const candidate = {
      title: routine.title,
      category: routine.category,
      startTime: routine.startTime,
      endTime: routine.endTime,
      days: routine.days,
      description: routine.description,
      completedDates: routine.completedDates,
      ...updates
    }

    const validationError = validateRoutine(candidate)

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      })
    }

    const conflict = await checkConflict(req.user._id, candidate, id)

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `"${conflict.title}" already exists during this time on a selected day.`,
        conflict: {
          id: conflict._id,
          title: conflict.title
        }
      })
    }

    Object.assign(routine, updates)

    await routine.save()

    res.status(200).json({
      success: true,
      message: 'Daily routine updated successfully.',
      routine
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update daily routine.',
      error: error.message
    })
  }
}

// DELETE ROUTINE
exports.deleteDailyRoutine = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid routine ID.'
      })
    }

    const routine = await DailyRoutine.findOneAndDelete({
      _id: id,
      user: req.user._id
    })

    if (!routine) {
      return res.status(404).json({
        success: false,
        message: 'Routine not found.'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Daily routine deleted successfully.'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete daily routine.',
      error: error.message
    })
  }
}
