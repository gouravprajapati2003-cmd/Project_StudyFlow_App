import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

import {
  Plus,
  Search,
  ClipboardList,
  Clock3,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Flag,
  AlertCircle,
  AlertTriangle,
  BookOpen,
  ListTodo,
  WifiOff
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import API from '../../services/api'
import { getTasksOffline, saveTasksOffline } from '../../services/offlineDB'
import '../../styles/Tasks.css'

const getToday = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const emptyForm = {
  title: '',
  subject: '',
  description: '',
  dueDate: '',
  priority: 'Medium',
  status: 'Pending'
}

const taskVariants = {
  hidden: { opacity: 0, y: 25, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: 'easeOut' }
  },
  exit: {
    opacity: 0,
    y: 15,
    scale: 0.96,
    transition: { duration: 0.2 }
  }
}

const modalVariants = {
  hidden: { opacity: 0, scale: 0.88, y: 25 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 260, damping: 23 }
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    y: 20,
    transition: { duration: 0.18 }
  }
}

// Get the currently logged-in account ID.
const getStoredAccountId = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('userData') || '{}')
    const user = stored.user || stored.data?.user || stored

    const id =
      user._id || user.id || user.userId || localStorage.getItem('userEmail')

    return String(id || 'guest')
  } catch {
    return String(localStorage.getItem('userEmail') || 'guest')
  }
}

// Account-specific localStorage key.
const getTasksStorageKey = accountId => `studyflow_tasks_${accountId}`

// Safely normalize date values from MongoDB.
const normalizeDueDate = value => {
  if (!value) return ''

  if (typeof value === 'string') {
    const dateOnly = value.slice(0, 10)

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
      return dateOnly
    }
  }

  const parsedDate = new Date(value)

  if (Number.isNaN(parsedDate.getTime())) {
    return ''
  }

  const year = parsedDate.getFullYear()
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0')
  const day = String(parsedDate.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// Normalize MongoDB task response.
const normalizeTask = task => ({
  ...task,
  id: String(task._id || task.id),
  title: String(task.title || ''),
  subject: String(task.subject || ''),
  description: String(task.description || ''),
  dueDate: normalizeDueDate(task.dueDate),
  priority: ['High', 'Medium', 'Low'].includes(task.priority)
    ? task.priority
    : 'Medium',
  status: ['Pending', 'In Progress', 'Completed'].includes(task.status)
    ? task.status
    : 'Pending'
})

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback

const Tasks = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [tasks, setTasks] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  const [isOfflineMode, setIsOfflineMode] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  )

  const [hasLoadedTasks, setHasLoadedTasks] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [taskForm, setTaskForm] = useState(emptyForm)

  const [deleteTarget, setDeleteTarget] = useState(null)

  const [accountId, setAccountId] = useState(getStoredAccountId)

  const [messageModal, setMessageModal] = useState({
    open: false,
    type: 'success',
    title: '',
    message: ''
  })

  const today = getToday()

  // MESSAGE MODAL - only for normal success/error messages.
  const showMessage = (type, title, message) => {
    setMessageModal({
      open: true,
      type,
      title,
      message
    })
  }

  const closeMessageModal = () => {
    setMessageModal(prev => ({
      ...prev,
      open: false
    }))
  }

  // Detect account changes from another browser tab.
  useEffect(() => {
    const syncAccount = event => {
      if (
        event.key === null ||
        event.key === 'userData' ||
        event.key === 'userToken' ||
        event.key === 'userEmail'
      ) {
        setAccountId(getStoredAccountId())
      }
    }

    window.addEventListener('storage', syncAccount)

    return () => {
      window.removeEventListener('storage', syncAccount)
    }
  }, [])

  // FETCH TASKS FROM API, WITH INDEXEDDB OFFLINE FALLBACK.
  useEffect(() => {
    let isMounted = true
    let isFetching = false

    const fetchTasks = async () => {
      if (isFetching) return

      isFetching = true

      setIsLoading(true)
      setHasLoadedTasks(false)

      try {
        const response = await API.get('/tasks')
        const serverTasks = response.data?.tasks

        if (!Array.isArray(serverTasks)) {
          throw new Error('Invalid tasks response from server.')
        }

        const normalizedTasks = serverTasks.map(normalizeTask)

        if (!isMounted || getStoredAccountId() !== accountId) {
          return
        }

        // Save API data to IndexedDB immediately.
        try {
          await saveTasksOffline(accountId, normalizedTasks)
          console.log('Tasks successfully saved to IndexedDB.')
        } catch (cacheError) {
          console.error('Unable to save tasks to IndexedDB:', cacheError)
        }

        if (!isMounted || getStoredAccountId() !== accountId) {
          return
        }

        setTasks(normalizedTasks)
        setIsOfflineMode(false)
        setHasLoadedTasks(true)
      } catch (error) {
        if (!isMounted || getStoredAccountId() !== accountId) {
          return
        }

        const connectionUnavailable = !navigator.onLine || !error.response

        setIsOfflineMode(connectionUnavailable)

        try {
          const cachedTasks = await getTasksOffline(accountId)

          if (!isMounted || getStoredAccountId() !== accountId) {
            return
          }

          setTasks(
            Array.isArray(cachedTasks) ? cachedTasks.map(normalizeTask) : []
          )

          setHasLoadedTasks(true)

          // Do not show a modal for offline mode.
          // The top offline banner handles this notification.
          if (!connectionUnavailable) {
            showMessage(
              'error',
              'Unable to Load Tasks',
              getErrorMessage(
                error,
                'Could not load your tasks. Please try again.'
              )
            )
          }
        } catch (cacheError) {
          console.error('Unable to read cached tasks:', cacheError)

          if (!isMounted) return

          setTasks([])
          setHasLoadedTasks(true)

          if (!connectionUnavailable) {
            showMessage(
              'error',
              'Unable to Load Tasks',
              'Could not load your tasks or saved offline data. Please check your connection and try again.'
            )
          }
        }
      } finally {
        isFetching = false

        if (isMounted && getStoredAccountId() === accountId) {
          setIsLoading(false)
        }
      }
    }

    const handleOffline = () => {
      setIsOfflineMode(true)
    }

    const handleOnline = () => {
      fetchTasks()
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    fetchTasks()

    return () => {
      isMounted = false

      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [accountId])

  // Keep IndexedDB up to date after a successful load and task changes.
  useEffect(() => {
    if (isLoading || !hasLoadedTasks || getStoredAccountId() !== accountId) {
      return
    }

    saveTasksOffline(accountId, tasks).catch(error => {
      console.error('Unable to cache tasks:', error)
    })
  }, [tasks, isLoading, hasLoadedTasks, accountId])

  // SYNC TASKS FOR NOTIFICATIONS.
  useEffect(() => {
    if (isLoading || getStoredAccountId() !== accountId) {
      return
    }

    try {
      localStorage.setItem(getTasksStorageKey(accountId), JSON.stringify(tasks))
    } catch (error) {
      console.error('Unable to sync tasks for notifications:', error)
    }
  }, [tasks, isLoading, accountId])

  // STATISTICS
  const totalTasks = tasks.length

  const completedTasks = tasks.filter(
    task => task.status === 'Completed'
  ).length

  const pendingTasks = tasks.filter(task => task.status === 'Pending').length

  const inProgressTasks = tasks.filter(
    task => task.status === 'In Progress'
  ).length

  // SEARCH AND FILTER
  const filteredTasks = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    return tasks.filter(task => {
      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        task.subject.toLowerCase().includes(search) ||
        task.description.toLowerCase().includes(search)

      const matchesPriority =
        priorityFilter === 'All' || task.priority === priorityFilter

      const matchesStatus =
        statusFilter === 'All' || task.status === statusFilter

      return matchesSearch && matchesPriority && matchesStatus
    })
  }, [tasks, searchTerm, priorityFilter, statusFilter])

  // OPEN ADD MODAL
  const openAddModal = () => {
    if (isOfflineMode) return

    setEditingId(null)
    setTaskForm({ ...emptyForm })
    setShowFormModal(true)
  }

  // OPEN EDIT MODAL
  const openEditModal = task => {
    if (isOfflineMode) return

    setEditingId(task.id)

    setTaskForm({
      title: task.title,
      subject: task.subject,
      description: task.description || '',
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status
    })

    setShowFormModal(true)
  }

  // CLOSE FORM MODAL
  const closeFormModal = () => {
    if (isSubmitting) return

    setShowFormModal(false)
    setEditingId(null)
    setTaskForm({ ...emptyForm })
  }

  // FORM INPUT CHANGE
  const handleFormChange = event => {
    const { name, value } = event.target

    setTaskForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // CREATE / UPDATE TASK
  const handleSubmit = async event => {
    event.preventDefault()

    if (isOfflineMode) return

    if (isSubmitting) return

    const title = taskForm.title.trim()
    const subject = taskForm.subject.trim()
    const description = taskForm.description.trim()

    if (!title || !subject || !taskForm.dueDate) {
      showMessage(
        'error',
        'Required Fields',
        'Please enter task title, subject and due date.'
      )
      return
    }

    if (title.length > 100 || subject.length > 80) {
      showMessage(
        'error',
        'Invalid Details',
        'Please check the maximum allowed length of task title and subject.'
      )
      return
    }

    if (description.length > 300) {
      showMessage(
        'error',
        'Description Too Long',
        'Task description cannot exceed 300 characters.'
      )
      return
    }

    if (
      !['High', 'Medium', 'Low'].includes(taskForm.priority) ||
      !['Pending', 'In Progress', 'Completed'].includes(taskForm.status)
    ) {
      showMessage(
        'error',
        'Invalid Task Details',
        'Please select a valid priority and task status.'
      )
      return
    }

    const taskData = {
      title,
      subject,
      description,
      dueDate: taskForm.dueDate,
      priority: taskForm.priority,
      status: taskForm.status
    }

    const requestAccountId = accountId
    const currentEditingId = editingId

    try {
      setIsSubmitting(true)

      if (currentEditingId) {
        const response = await API.put(`/tasks/${currentEditingId}`, taskData)

        if (getStoredAccountId() !== requestAccountId) {
          return
        }

        const savedTask = response.data?.task

        if (!savedTask) {
          throw new Error('The server did not return the updated task.')
        }

        const normalizedTask = normalizeTask(savedTask)

        setTasks(prev =>
          prev.map(task =>
            task.id === currentEditingId ? normalizedTask : task
          )
        )

        setShowFormModal(false)
        setEditingId(null)
        setTaskForm({ ...emptyForm })

        showMessage(
          'success',
          'Task Updated',
          `${title} has been updated successfully.`
        )
      } else {
        const response = await API.post('/tasks', taskData)

        if (getStoredAccountId() !== requestAccountId) {
          return
        }

        const savedTask = response.data?.task

        if (!savedTask) {
          throw new Error('The server did not return the created task.')
        }

        const normalizedTask = normalizeTask(savedTask)

        setTasks(prev => [normalizedTask, ...prev])

        setShowFormModal(false)
        setTaskForm({ ...emptyForm })

        showMessage(
          'success',
          'Task Added',
          `${title} has been added successfully.`
        )
      }
    } catch (error) {
      if (getStoredAccountId() === requestAccountId) {
        showMessage(
          'error',
          currentEditingId ? 'Update Failed' : 'Unable to Add Task',
          getErrorMessage(error, 'Something went wrong. Please try again.')
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // TOGGLE TASK STATUS
  const toggleTaskStatus = async task => {
    if (isOfflineMode) return

    const requestAccountId = accountId
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed'

    try {
      const response = await API.put(`/tasks/${task.id}`, {
        status: nextStatus
      })

      if (getStoredAccountId() !== requestAccountId) {
        return
      }

      const savedTask = response.data?.task

      if (!savedTask) {
        throw new Error('The server did not return the updated task.')
      }

      const normalizedTask = normalizeTask(savedTask)

      setTasks(prev =>
        prev.map(item => (item.id === task.id ? normalizedTask : item))
      )
    } catch (error) {
      if (getStoredAccountId() === requestAccountId) {
        showMessage(
          'error',
          'Status Update Failed',
          getErrorMessage(
            error,
            'Unable to update task status. Please try again.'
          )
        )
      }
    }
  }

  // DELETE TASK
  const handleDeleteTask = async () => {
    if (isOfflineMode || !deleteTarget || isDeleting) return

    const target = deleteTarget
    const deletedTitle = target.title
    const deletedId = target.id
    const requestAccountId = accountId

    try {
      setIsDeleting(true)

      await API.delete(`/tasks/${deletedId}`)

      if (getStoredAccountId() !== requestAccountId) {
        return
      }

      setTasks(prev => prev.filter(task => task.id !== deletedId))

      setDeleteTarget(null)

      showMessage(
        'success',
        'Task Deleted',
        `${deletedTitle} has been deleted successfully.`
      )
    } catch (error) {
      if (getStoredAccountId() === requestAccountId) {
        showMessage(
          'error',
          'Delete Failed',
          getErrorMessage(
            error,
            'Unable to delete this task. Please try again.'
          )
        )
      }
    } finally {
      setIsDeleting(false)
    }
  }

  // DATE FORMAT
  const formatDate = date => {
    if (!date) return 'No due date'

    const parsedDate = new Date(`${date}T00:00:00`)

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Invalid date'
    }

    return parsedDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  // DUE DATE LABEL
  const getDueLabel = date => {
    if (!date) return 'No Date'
    if (date < today) return 'Overdue'
    if (date === today) return 'Due Today'

    return 'Upcoming'
  }

  const getPriorityClass = priority =>
    String(priority || 'Medium').toLowerCase()

  const getStatusClass = status => {
    if (status === 'Completed') return 'completed'
    if (status === 'In Progress') return 'in-progress'

    return 'pending'
  }

  return (
    <div className='dashboard-layout'>
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='dashboard-content tasks-page'>
          {/* AUTOMATIC OFFLINE MESSAGE */}
          <AnimatePresence>
            {isOfflineMode && (
              <motion.div
                className='tasks-offline-banner'
                initial={{ opacity: 0, y: -12, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -12, height: 0 }}
                transition={{ duration: 0.25 }}
                role='status'
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 16px',
                  marginBottom: '20px',
                  borderRadius: '12px',
                  background: 'rgba(217, 161, 46, 0.12)',
                  border: '1px solid rgba(217, 161, 46, 0.3)',
                  color: 'var(--text-primary, inherit)',
                  overflow: 'hidden'
                }}
              >
                <WifiOff size={19} style={{ flexShrink: 0 }} />

                <span>
                  You are offline. Viewing your saved tasks. Changes will be
                  available when your internet connection is restored.
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PAGE HEADER */}
          <motion.div
            className='tasks-page-header'
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div>
              <span className='section-eyebrow'>STAY PRODUCTIVE</span>

              <h1>My Tasks</h1>

              <p>Plan your work, manage deadlines and track your progress.</p>
            </div>

            <motion.button
              type='button'
              className='tasks-add-btn'
              onClick={openAddModal}
              disabled={isOfflineMode}
              title={isOfflineMode ? 'Available when online' : 'Add New Task'}
              whileHover={
                !isOfflineMode
                  ? {
                      y: -3,
                      scale: 1.03
                    }
                  : {}
              }
              whileTap={!isOfflineMode ? { scale: 0.95 } : {}}
              style={{
                opacity: isOfflineMode ? 0.55 : 1,
                cursor: isOfflineMode ? 'not-allowed' : 'pointer'
              }}
            >
              <Plus size={19} />
              Add New Task
            </motion.button>
          </motion.div>

          {/* STATISTICS */}
          <div className='tasks-stats-grid'>
            {[
              {
                label: 'Total Tasks',
                value: totalTasks,
                icon: ClipboardList,
                color: 'coral'
              },
              {
                label: 'Pending Tasks',
                value: pendingTasks,
                icon: Clock3,
                color: 'amber'
              },
              {
                label: 'In Progress',
                value: inProgressTasks,
                icon: ListTodo,
                color: 'purple'
              },
              {
                label: 'Completed',
                value: completedTasks,
                icon: CheckCircle2,
                color: 'teal'
              }
            ].map((stat, index) => {
              const Icon = stat.icon

              return (
                <motion.div
                  className='tasks-stat-card'
                  key={stat.label}
                  initial={{
                    opacity: 0,
                    y: 25
                  }}
                  animate={{
                    opacity: 1,
                    y: 0
                  }}
                  transition={{
                    delay: index * 0.1,
                    duration: 0.45
                  }}
                  whileHover={{
                    y: -7,
                    transition: { duration: 0.25 }
                  }}
                >
                  <div className={`tasks-stat-icon ${stat.color}`}>
                    <Icon size={21} />
                  </div>

                  <span>{stat.label}</span>

                  <h3>{String(stat.value).padStart(2, '0')}</h3>
                </motion.div>
              )
            })}
          </div>

          {/* TOOLBAR */}
          <motion.div
            className='tasks-toolbar'
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className='tasks-search-wrapper'>
              <Search size={19} />

              <input
                type='search'
                placeholder='Search tasks or subjects...'
                value={searchTerm}
                onChange={event => setSearchTerm(event.target.value)}
              />

              {searchTerm && (
                <button
                  type='button'
                  onClick={() => setSearchTerm('')}
                  aria-label='Clear search'
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className='tasks-filters'>
              <select
                value={priorityFilter}
                onChange={event => setPriorityFilter(event.target.value)}
                aria-label='Filter by priority'
              >
                <option value='All'>All Priorities</option>
                <option value='High'>High Priority</option>
                <option value='Medium'>Medium Priority</option>
                <option value='Low'>Low Priority</option>
              </select>

              <select
                value={statusFilter}
                onChange={event => setStatusFilter(event.target.value)}
                aria-label='Filter by status'
              >
                <option value='All'>All Status</option>
                <option value='Pending'>Pending</option>
                <option value='In Progress'>In Progress</option>
                <option value='Completed'>Completed</option>
              </select>
            </div>

            <span className='tasks-result-count'>
              {filteredTasks.length} Tasks
            </span>
          </motion.div>

          {/* TASK LIST */}
          <div className='tasks-list'>
            {isLoading ? (
              <motion.div
                className='tasks-empty'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <Clock3 size={38} />

                <h3>Loading Tasks...</h3>

                <p>Fetching your tasks from StudyFlow.</p>
              </motion.div>
            ) : (
              <AnimatePresence mode='popLayout'>
                {filteredTasks.length > 0 ? (
                  filteredTasks.map((task, index) => {
                    const dueLabel = getDueLabel(task.dueDate)

                    return (
                      <motion.div
                        className={`task-card ${
                          task.status === 'Completed' ? 'task-is-completed' : ''
                        }`}
                        key={task.id}
                        layout
                        variants={taskVariants}
                        initial='hidden'
                        animate='visible'
                        exit='exit'
                        transition={{
                          delay: index * 0.05,
                          layout: { duration: 0.3 }
                        }}
                        whileHover={{
                          y: -6,
                          transition: {
                            duration: 0.22,
                            ease: 'easeOut'
                          }
                        }}
                      >
                        <button
                          type='button'
                          className={`task-check-btn ${
                            task.status === 'Completed' ? 'checked' : ''
                          }`}
                          onClick={() => toggleTaskStatus(task)}
                          disabled={isOfflineMode}
                          aria-label={
                            task.status === 'Completed'
                              ? 'Mark as pending'
                              : 'Mark as completed'
                          }
                          title={
                            isOfflineMode
                              ? 'Status update is available when online'
                              : 'Update task status'
                          }
                          style={{
                            opacity: isOfflineMode ? 0.55 : 1,
                            cursor: isOfflineMode ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {task.status === 'Completed' ? (
                            <CheckCircle2 size={23} />
                          ) : (
                            <Circle size={23} />
                          )}
                        </button>

                        <div className='task-main-content'>
                          <div className='task-title-row'>
                            <h3>{task.title}</h3>

                            <span
                              className={`task-priority ${getPriorityClass(
                                task.priority
                              )}`}
                            >
                              <Flag size={12} />
                              {task.priority}
                            </span>
                          </div>

                          <div className='task-subject'>
                            <BookOpen size={14} />
                            {task.subject}
                          </div>

                          {task.description && (
                            <p className='task-description'>
                              {task.description}
                            </p>
                          )}

                          <div className='task-meta'>
                            <span className='task-due-date'>
                              <CalendarDays size={14} />
                              {formatDate(task.dueDate)}
                            </span>

                            <span
                              className={`task-due-label ${dueLabel
                                .toLowerCase()
                                .replace(' ', '-')}`}
                            >
                              {dueLabel}
                            </span>

                            <span
                              className={`task-status ${getStatusClass(
                                task.status
                              )}`}
                            >
                              {task.status}
                            </span>
                          </div>
                        </div>

                        <div className='task-card-actions'>
                          <motion.button
                            type='button'
                            className='task-edit-btn'
                            onClick={() => openEditModal(task)}
                            disabled={isOfflineMode}
                            aria-label='Edit task'
                            title={
                              isOfflineMode
                                ? 'Editing is available when online'
                                : 'Edit task'
                            }
                            whileHover={
                              !isOfflineMode
                                ? {
                                    y: -2,
                                    scale: 1.06
                                  }
                                : {}
                            }
                            whileTap={!isOfflineMode ? { scale: 0.94 } : {}}
                            style={{
                              opacity: isOfflineMode ? 0.5 : 1,
                              cursor: isOfflineMode ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <Pencil size={16} />
                          </motion.button>

                          <motion.button
                            type='button'
                            className='task-delete-btn'
                            onClick={() => setDeleteTarget(task)}
                            disabled={isOfflineMode}
                            aria-label='Delete task'
                            title={
                              isOfflineMode
                                ? 'Deleting is available when online'
                                : 'Delete task'
                            }
                            whileHover={
                              !isOfflineMode
                                ? {
                                    y: -2,
                                    scale: 1.06
                                  }
                                : {}
                            }
                            whileTap={!isOfflineMode ? { scale: 0.94 } : {}}
                            style={{
                              opacity: isOfflineMode ? 0.5 : 1,
                              cursor: isOfflineMode ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <Trash2 size={16} />
                          </motion.button>
                        </div>
                      </motion.div>
                    )
                  })
                ) : (
                  <motion.div
                    className='tasks-empty'
                    initial={{
                      opacity: 0,
                      y: 20
                    }}
                    animate={{
                      opacity: 1,
                      y: 0
                    }}
                  >
                    <ClipboardList size={42} />

                    <h3>No Tasks Found</h3>

                    <p>
                      {searchTerm ||
                      priorityFilter !== 'All' ||
                      statusFilter !== 'All'
                        ? 'Try changing your search or filters.'
                        : 'You have no tasks yet. Add your first task to get started.'}
                    </p>

                    {!isOfflineMode &&
                      !searchTerm &&
                      priorityFilter === 'All' &&
                      statusFilter === 'All' && (
                        <button
                          type='button'
                          className='tasks-add-btn'
                          onClick={openAddModal}
                        >
                          <Plus size={17} />
                          Add New Task
                        </button>
                      )}
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </main>
      </div>

      {/* ADD / EDIT MODAL */}
      <AnimatePresence>
        {showFormModal && !isOfflineMode && (
          <motion.div
            className='tasks-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget && !isSubmitting) {
                closeFormModal()
              }
            }}
          >
            <motion.div
              className='tasks-modal'
              variants={modalVariants}
              initial='hidden'
              animate='visible'
              exit='exit'
            >
              <div className='tasks-modal-header'>
                <div>
                  <h2>{editingId ? 'Edit Task' : 'Create New Task'}</h2>

                  <p>
                    {editingId
                      ? 'Update your task details.'
                      : 'Add a new task to your study plan.'}
                  </p>
                </div>

                <button
                  type='button'
                  className='tasks-modal-close'
                  onClick={closeFormModal}
                  aria-label='Close modal'
                  disabled={isSubmitting}
                >
                  <X size={20} />
                </button>
              </div>

              <form className='tasks-form' onSubmit={handleSubmit}>
                <div className='tasks-form-group'>
                  <label>
                    Task Title <span>*</span>
                  </label>

                  <input
                    type='text'
                    name='title'
                    placeholder='e.g. Complete DSA Assignment'
                    value={taskForm.title}
                    onChange={handleFormChange}
                    maxLength={100}
                    required
                  />
                </div>

                <div className='tasks-form-group'>
                  <label>
                    Subject <span>*</span>
                  </label>

                  <input
                    type='text'
                    name='subject'
                    placeholder='e.g. Data Structures & Algorithms'
                    value={taskForm.subject}
                    onChange={handleFormChange}
                    maxLength={80}
                    required
                  />
                </div>

                <div className='tasks-form-group'>
                  <label>Description</label>

                  <textarea
                    name='description'
                    placeholder='Write a short description...'
                    value={taskForm.description}
                    onChange={handleFormChange}
                    maxLength={300}
                    rows={3}
                  />
                </div>

                <div className='tasks-form-row'>
                  <div className='tasks-form-group'>
                    <label>
                      Due Date <span>*</span>
                    </label>

                    <input
                      type='date'
                      name='dueDate'
                      min={editingId ? undefined : today}
                      value={taskForm.dueDate}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className='tasks-form-group'>
                    <label>Priority</label>

                    <select
                      name='priority'
                      value={taskForm.priority}
                      onChange={handleFormChange}
                    >
                      <option value='High'>High</option>
                      <option value='Medium'>Medium</option>
                      <option value='Low'>Low</option>
                    </select>
                  </div>
                </div>

                <div className='tasks-form-group'>
                  <label>Task Status</label>

                  <select
                    name='status'
                    value={taskForm.status}
                    onChange={handleFormChange}
                  >
                    <option value='Pending'>Pending</option>
                    <option value='In Progress'>In Progress</option>
                    <option value='Completed'>Completed</option>
                  </select>
                </div>

                <div className='tasks-form-actions'>
                  <button
                    type='button'
                    className='tasks-cancel-btn'
                    onClick={closeFormModal}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>

                  <button
                    type='submit'
                    className='tasks-submit-btn'
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? 'Please Wait...'
                      : editingId
                      ? 'Save Changes'
                      : 'Create Task'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION */}
      <AnimatePresence>
        {deleteTarget && !isOfflineMode && (
          <motion.div
            className='tasks-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget && !isDeleting) {
                setDeleteTarget(null)
              }
            }}
          >
            <motion.div
              className='tasks-confirm-modal'
              variants={modalVariants}
              initial='hidden'
              animate='visible'
              exit='exit'
            >
              <div className='tasks-confirm-icon'>
                <AlertTriangle size={26} />
              </div>

              <h2>Delete Task?</h2>

              <p>
                Are you sure you want to delete{' '}
                <strong>{deleteTarget.title}</strong>? This action cannot be
                undone.
              </p>

              <div className='tasks-form-actions'>
                <button
                  type='button'
                  className='tasks-cancel-btn'
                  onClick={() => setDeleteTarget(null)}
                  disabled={isDeleting}
                >
                  Cancel
                </button>

                <button
                  type='button'
                  className='tasks-danger-btn'
                  onClick={handleDeleteTask}
                  disabled={isDeleting}
                >
                  <Trash2 size={16} />

                  {isDeleting ? 'Deleting...' : 'Delete Task'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUCCESS / ERROR MESSAGE */}
      <AnimatePresence>
        {messageModal.open && (
          <motion.div
            className='tasks-modal-overlay tasks-message-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className='tasks-confirm-modal tasks-message-modal'
              variants={modalVariants}
              initial='hidden'
              animate='visible'
              exit='exit'
            >
              <div className={`tasks-message-icon ${messageModal.type}`}>
                {messageModal.type === 'success' ? (
                  <CheckCircle2 size={27} />
                ) : (
                  <AlertCircle size={27} />
                )}
              </div>

              <h2>{messageModal.title}</h2>

              <p>{messageModal.message}</p>

              <button
                type='button'
                className='tasks-submit-btn tasks-message-btn'
                onClick={closeMessageModal}
              >
                Okay
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Tasks
