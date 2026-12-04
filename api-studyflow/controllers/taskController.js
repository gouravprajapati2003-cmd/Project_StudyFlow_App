const mongoose = require('mongoose')
const Task = require('../models/Task')

// Validate and normalize YYYY-MM-DD date
const parseDueDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null
  }

  return date
}

const allowedPriorities = ['High', 'Medium', 'Low']
const allowedStatuses = ['Pending', 'In Progress', 'Completed']

// GET ALL TASKS
exports.getTasks = async (req, res) => {
  const tasks = await Task.find({ user: req.user._id })
    .sort({ dueDate: 1, createdAt: -1 })
    .lean()

  return res.status(200).json({
    success: true,
    count: tasks.length,
    tasks
  })
}

// CREATE TASK
exports.createTask = async (req, res) => {
  const {
    title,
    subject,
    description = '',
    dueDate,
    priority = 'Medium',
    status = 'Pending'
  } = req.body

  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof subject !== 'string' ||
    !subject.trim() ||
    !dueDate
  ) {
    return res.status(400).json({
      success: false,
      message: 'Task title, subject and due date are required.'
    })
  }

  if (
    typeof description !== 'string' ||
    !allowedPriorities.includes(priority) ||
    !allowedStatuses.includes(status)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task details, priority or status.'
    })
  }

  const parsedDate = parseDueDate(dueDate)

  if (!parsedDate) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid due date in YYYY-MM-DD format.'
    })
  }

  const task = await Task.create({
    user: req.user._id,
    title: title.trim(),
    subject: subject.trim(),
    description: description.trim(),
    dueDate: parsedDate,
    priority,
    status
  })

  return res.status(201).json({
    success: true,
    message: 'Task created successfully.',
    task
  })
}

// UPDATE TASK
exports.updateTask = async (req, res) => {
  const { id } = req.params

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task ID.'
    })
  }

  const { title, subject, description, dueDate, priority, status } = req.body

  const updates = {}

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Task title cannot be empty.'
      })
    }

    updates.title = title.trim()
  }

  if (subject !== undefined) {
    if (typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subject cannot be empty.'
      })
    }

    updates.subject = subject.trim()
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Description must be text.'
      })
    }

    updates.description = description.trim()
  }

  if (dueDate !== undefined) {
    const parsedDate = parseDueDate(dueDate)

    if (!parsedDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid due date in YYYY-MM-DD format.'
      })
    }

    updates.dueDate = parsedDate
  }

  if (priority !== undefined) {
    if (!allowedPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task priority.'
      })
    }

    updates.priority = priority
  }

  if (status !== undefined) {
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task status.'
      })
    }

    updates.status = status
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please provide at least one field to update.'
    })
  }

  const task = await Task.findOneAndUpdate(
    {
      _id: id,
      user: req.user._id
    },
    { $set: updates },
    {
      new: true,
      runValidators: true
    }
  )

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found.'
    })
  }

  return res.status(200).json({
    success: true,
    message: 'Task updated successfully.',
    task
  })
}

// DELETE TASK
exports.deleteTask = async (req, res) => {
  const { id } = req.params

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task ID.'
    })
  }

  const task = await Task.findOneAndDelete({
    _id: id,
    user: req.user._id
  })

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found.'
    })
  }

  return res.status(200).json({
    success: true,
    message: 'Task deleted successfully.'
  })
}
