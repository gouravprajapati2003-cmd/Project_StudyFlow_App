const mongoose = require('mongoose')
const Subject = require('../models/Subject')

// GET all subjects of logged-in user
const getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({
      user: req.user._id
    }).sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: subjects.length,
      subjects
    })
  } catch (error) {
    console.error('Get Subjects Error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch subjects'
    })
  }
}

// CREATE subject
const createSubject = async (req, res) => {
  try {
    const {
      name,
      code,
      teacher,
      totalChapters,
      completedChapters = 0,
      color = '#E97860'
    } = req.body

    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Valid subject name is required (maximum 80 characters)'
      })
    }

    if (typeof code !== 'string' || !code.trim() || code.trim().length > 20) {
      return res.status(400).json({
        success: false,
        message: 'Valid subject code is required (maximum 20 characters)'
      })
    }

    if (!Number.isInteger(totalChapters) || totalChapters < 1) {
      return res.status(400).json({
        success: false,
        message: 'Total chapters must be an integer of at least 1'
      })
    }

    if (
      !Number.isInteger(completedChapters) ||
      completedChapters < 0 ||
      completedChapters > totalChapters
    ) {
      return res.status(400).json({
        success: false,
        message: 'Completed chapters must be between 0 and total chapters'
      })
    }

    if (
      teacher !== undefined &&
      (typeof teacher !== 'string' || teacher.trim().length > 60)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Teacher name must not exceed 60 characters'
      })
    }

    if (typeof color !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid hex color'
      })
    }

    const subject = await Subject.create({
      user: req.user._id,
      name: name.trim(),
      code: code.trim().toUpperCase(),
      teacher: teacher?.trim() || 'Not Assigned',
      totalChapters,
      completedChapters,
      color
    })

    return res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      subject
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This subject code already exists'
      })
    }

    console.error('Create Subject Error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to create subject'
    })
  }
}

// UPDATE subject
const updateSubject = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject ID'
      })
    }

    const allowedFields = [
      'name',
      'code',
      'teacher',
      'totalChapters',
      'completedChapters',
      'color'
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field]
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update'
      })
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== 'string' ||
        !updates.name.trim() ||
        updates.name.trim().length > 80)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid subject name'
      })
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim()
    }

    if (updates.code !== undefined) {
      if (
        typeof updates.code !== 'string' ||
        !updates.code.trim() ||
        updates.code.trim().length > 20
      ) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid subject code'
        })
      }

      updates.code = updates.code.trim().toUpperCase()
    }

    if (updates.teacher !== undefined) {
      if (
        typeof updates.teacher !== 'string' ||
        updates.teacher.trim().length > 60
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid teacher name'
        })
      }

      updates.teacher = updates.teacher.trim() || 'Not Assigned'
    }

    if (
      updates.totalChapters !== undefined &&
      (!Number.isInteger(updates.totalChapters) || updates.totalChapters < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Total chapters must be an integer of at least 1'
      })
    }

    if (
      updates.completedChapters !== undefined &&
      (!Number.isInteger(updates.completedChapters) ||
        updates.completedChapters < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Completed chapters must be a non-negative integer'
      })
    }

    if (
      updates.color !== undefined &&
      (typeof updates.color !== 'string' ||
        !/^#[0-9A-Fa-f]{6}$/.test(updates.color))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject color'
      })
    }

    const currentSubject = await Subject.findOne({
      _id: id,
      user: req.user._id
    })

    if (!currentSubject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      })
    }

    const finalTotal = updates.totalChapters ?? currentSubject.totalChapters

    const finalCompleted =
      updates.completedChapters ?? currentSubject.completedChapters

    if (finalCompleted > finalTotal) {
      return res.status(400).json({
        success: false,
        message: 'Completed chapters cannot exceed total chapters'
      })
    }

    Object.assign(currentSubject, updates)

    await currentSubject.save()

    return res.status(200).json({
      success: true,
      message: 'Subject updated successfully',
      subject: currentSubject
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This subject code already exists'
      })
    }

    console.error('Update Subject Error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to update subject'
    })
  }
}

// DELETE subject
const deleteSubject = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject ID'
      })
    }

    const subject = await Subject.findOneAndDelete({
      _id: id,
      user: req.user._id
    })

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Subject deleted successfully'
    })
  } catch (error) {
    console.error('Delete Subject Error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to delete subject'
    })
  }
}

module.exports = {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject
}
