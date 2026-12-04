const Subject = require('../models/Subject')
const Task = require('../models/Task')
const Schedule = require('../models/Schedule')
const DailyRoutine = require('../models/DailyRoutine')

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

const toDateString = date => {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const parseDate = value => {
  if (!DATE_REGEX.test(value)) return null

  const date = new Date(`${value}T00:00:00.000Z`)

  return toDateString(date) === value ? date : null
}

const addDays = (date, amount) => {
  const result = new Date(date)
  result.setUTCDate(result.getUTCDate() + amount)
  return result
}

const getDurationHours = (startTime, endTime) => {
  if (!startTime || !endTime) return 0

  const [startHour, startMinute] = startTime.split(':').map(Number)
  const [endHour, endMinute] = endTime.split(':').map(Number)

  const start = startHour * 60 + startMinute
  const end = endHour * 60 + endMinute

  const minutes = end - start

  return minutes > 0 ? minutes / 60 : 0
}

const getOccurrence = (activity, date) => {
  const occurrenceDate = toDateString(date)
  const templateDate = parseDate(activity.date)

  if (!templateDate || date < templateDate) return null

  if (activity.repeat === 'Never' && occurrenceDate !== activity.date) {
    return null
  }

  if (activity.repeat === 'Weekly') {
    if (date.getUTCDay() !== templateDate.getUTCDay()) {
      return null
    }
  }

  if (!['Never', 'Daily', 'Weekly'].includes(activity.repeat)) {
    return null
  }

  const completed =
    activity.repeat === 'Never'
      ? Boolean(activity.completed)
      : (activity.completedDates || []).includes(occurrenceDate)

  return {
    _id: activity._id,
    title: activity.title,
    category: activity.category,
    date: occurrenceDate,
    startTime: activity.startTime,
    endTime: activity.endTime,
    subject: activity.subject || '',
    repeat: activity.repeat,
    completed,
    duration: getDurationHours(activity.startTime, activity.endTime)
  }
}

// GET /api/dashboard/overview
const getDashboardOverview = async (req, res) => {
  try {
    const requestedDate = req.query.date || toDateString(new Date())
    const selectedDate = parseDate(requestedDate)

    if (!selectedDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date in YYYY-MM-DD format'
      })
    }

    const userId = req.user._id

    // Calculate Monday to Sunday for the selected week.
    const dayOfWeek = selectedDate.getUTCDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek

    const weekStart = addDays(selectedDate, mondayOffset)
    const weekDates = Array.from({ length: 7 }, (_, index) =>
      addDays(weekStart, index)
    )

    const weekStartString = toDateString(weekStart)
    const weekEndString = toDateString(weekDates[6])
    const selectedDateString = toDateString(selectedDate)

    const [subjects, tasks, schedules, routines] = await Promise.all([
      Subject.find({ user: userId })
        .select('name code totalChapters completedChapters color')
        .sort({ createdAt: -1 })
        .lean(),

      Task.find({ user: userId })
        .select('title subject dueDate priority status')
        .sort({ dueDate: 1 })
        .lean(),

      Schedule.find({
        user: userId,
        date: { $lte: weekEndString }
      })
        .select(
          'title category date startTime endTime subject repeat completed completedDates'
        )
        .lean(),

      DailyRoutine.find({ user: userId })
        .select(
          'title category startTime endTime days description completedDates'
        )
        .sort({ startTime: 1 })
        .lean()
    ])

    // SUBJECT OVERVIEW
    const totalChapters = subjects.reduce(
      (total, subject) => total + subject.totalChapters,
      0
    )

    const completedChapters = subjects.reduce(
      (total, subject) => total + subject.completedChapters,
      0
    )

    const chapterProgress = totalChapters
      ? Math.round((completedChapters / totalChapters) * 100)
      : 0

    // TASK OVERVIEW
    const completedTasks = tasks.filter(
      task => task.status === 'Completed'
    ).length

    const pendingTasks = tasks.filter(task => task.status === 'Pending').length

    const inProgressTasks = tasks.filter(
      task => task.status === 'In Progress'
    ).length

    const overdueTasks = tasks.filter(task => {
      if (task.status === 'Completed' || !task.dueDate) return false

      const dueDate = new Date(task.dueDate)

      if (Number.isNaN(dueDate.getTime())) return false

      return toDateString(dueDate) < selectedDateString
    }).length

    const upcomingTasks = tasks
      .filter(task => {
        if (task.status === 'Completed' || !task.dueDate) return false

        const dueDate = new Date(task.dueDate)

        return (
          !Number.isNaN(dueDate.getTime()) &&
          toDateString(dueDate) >= selectedDateString
        )
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5)
      .map(task => ({
        _id: task._id,
        title: task.title,
        subject: task.subject,
        dueDate: task.dueDate,
        priority: task.priority,
        status: task.status
      }))

    // TODAY'S SCHEDULE
    const todaySchedule = schedules
      .map(activity => getOccurrence(activity, selectedDate))
      .filter(Boolean)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))

    const todayStudyHours = todaySchedule
      .filter(activity => activity.category === 'Study')
      .reduce((total, activity) => total + activity.duration, 0)

    const completedTodaySchedule = todaySchedule.filter(
      activity => activity.completed
    ).length

    // WEEKLY STUDY HOURS
    const weeklyStudyData = weekDates.map(date => {
      const dateString = toDateString(date)

      const dayActivities = schedules
        .map(activity => getOccurrence(activity, date))
        .filter(
          activity =>
            activity &&
            activity.category === 'Study' &&
            activity.date === dateString
        )

      const hours = dayActivities.reduce(
        (total, activity) => total + activity.duration,
        0
      )

      const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

      return {
        day: labels[date.getUTCDay()],
        date: dateString,
        hours: Number(hours.toFixed(2))
      }
    })

    const weeklyStudyHours = weeklyStudyData.reduce(
      (total, day) => total + day.hours,
      0
    )

    // TODAY'S DAILY ROUTINE
    const todayDayNumber = selectedDate.getUTCDay()

    const todayRoutines = routines
      .filter(routine => routine.days.includes(todayDayNumber))
      .map(routine => ({
        _id: routine._id,
        title: routine.title,
        category: routine.category,
        startTime: routine.startTime,
        endTime: routine.endTime,
        description: routine.description,
        completed: (routine.completedDates || []).includes(selectedDateString)
      }))

    const completedRoutines = todayRoutines.filter(
      routine => routine.completed
    ).length

    // PRODUCTIVITY:
    // Average completion rate of today's schedule and applicable routines.
    const productivityItems = [...todaySchedule, ...todayRoutines]

    const productivityCompleted = productivityItems.filter(
      item => item.completed
    ).length

    const productivity = productivityItems.length
      ? Math.round((productivityCompleted / productivityItems.length) * 100)
      : 0

    return res.status(200).json({
      success: true,
      date: selectedDateString,

      stats: {
        totalSubjects: subjects.length,
        totalChapters,
        completedChapters,
        chapterProgress,

        totalTasks: tasks.length,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,

        weeklyStudyHours: Number(weeklyStudyHours.toFixed(2)),
        todayStudyHours: Number(todayStudyHours.toFixed(2)),

        productivity
      },

      subjects,

      today: {
        schedule: todaySchedule,
        totalSchedule: todaySchedule.length,
        completedSchedule: completedTodaySchedule,

        routines: todayRoutines,
        totalRoutines: todayRoutines.length,
        completedRoutines
      },

      upcomingTasks,

      weeklyStudyData,

      week: {
        startDate: weekStartString,
        endDate: weekEndString
      }
    })
  } catch (error) {
    console.error('Dashboard Overview Error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch dashboard overview'
    })
  }
}

module.exports = {
  getDashboardOverview
}
