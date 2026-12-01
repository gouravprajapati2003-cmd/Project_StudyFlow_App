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
  ListTodo
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import '../../styles/Tasks.css'

const STORAGE_KEY = 'studyflow_tasks'

const today = new Date().toISOString().split('T')[0]

const initialTasks = [
  {
    id: 1,
    title: 'Complete DSA Assignment',
    subject: 'Data Structures & Algorithms',
    description: 'Complete the linked list and tree questions.',
    dueDate: '2026-12-03',
    priority: 'High',
    status: 'Pending'
  },
  {
    id: 2,
    title: 'Revise DBMS Normalization',
    subject: 'Database Management',
    description: 'Revise 1NF, 2NF, 3NF and BCNF.',
    dueDate: '2026-12-04',
    priority: 'Medium',
    status: 'In Progress'
  },
  {
    id: 3,
    title: 'JavaScript Practice',
    subject: 'JavaScript Programming',
    description: 'Practice promises, async and await.',
    dueDate: '2026-12-02',
    priority: 'High',
    status: 'Completed'
  },
  {
    id: 4,
    title: 'Read Operating Systems Notes',
    subject: 'Operating Systems',
    description: 'Revise process scheduling algorithms.',
    dueDate: '2026-12-06',
    priority: 'Low',
    status: 'Pending'
  },
  {
    id: 5,
    title: 'Computer Networks Preparation',
    subject: 'Computer Networks',
    description: 'Study the OSI and TCP/IP models.',
    dueDate: '2026-12-05',
    priority: 'Medium',
    status: 'In Progress'
  }
]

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

const Tasks = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [tasks, setTasks] = useState(() => {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEY)
      return savedTasks === null ? initialTasks : JSON.parse(savedTasks)
    } catch {
      return initialTasks
    }
  })

  // Keep tasks available across pages so Notifications can read their deadlines.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  const [searchTerm, setSearchTerm] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [taskForm, setTaskForm] = useState(emptyForm)

  const [deleteTarget, setDeleteTarget] = useState(null)

  const [messageModal, setMessageModal] = useState({
    open: false,
    type: 'success',
    title: '',
    message: ''
  })

  const totalTasks = tasks.length
  const completedTasks = tasks.filter(
    task => task.status === 'Completed'
  ).length

  const pendingTasks = tasks.filter(task => task.status === 'Pending').length

  const inProgressTasks = tasks.filter(
    task => task.status === 'In Progress'
  ).length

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

  const showMessage = (type, title, message) => {
    setMessageModal({ open: true, type, title, message })
  }

  const closeMessageModal = () => {
    setMessageModal(prev => ({ ...prev, open: false }))
  }

  const openAddModal = () => {
    setEditingId(null)
    setTaskForm({ ...emptyForm })
    setShowFormModal(true)
  }

  const openEditModal = task => {
    setEditingId(task.id)
    setTaskForm({
      title: task.title,
      subject: task.subject,
      description: task.description,
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status
    })
    setShowFormModal(true)
  }

  const closeFormModal = () => {
    setShowFormModal(false)
    setEditingId(null)
    setTaskForm({ ...emptyForm })
  }

  const handleFormChange = e => {
    const { name, value } = e.target
    setTaskForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = e => {
    e.preventDefault()

    const title = taskForm.title.trim()
    const subject = taskForm.subject.trim()

    if (!title || !subject || !taskForm.dueDate) {
      showMessage(
        'error',
        'Required Fields',
        'Please enter task title, subject and due date.'
      )
      return
    }

    const taskData = {
      id: editingId || Date.now(),
      title,
      subject,
      description: taskForm.description.trim(),
      dueDate: taskForm.dueDate,
      priority: taskForm.priority,
      status: taskForm.status
    }

    if (editingId) {
      setTasks(prev =>
        prev.map(task => (task.id === editingId ? taskData : task))
      )

      closeFormModal()

      showMessage(
        'success',
        'Task Updated',
        `${title} has been updated successfully.`
      )
    } else {
      setTasks(prev => [taskData, ...prev])

      closeFormModal()

      showMessage(
        'success',
        'Task Added',
        `${title} has been added successfully.`
      )
    }
  }

  const toggleTaskStatus = task => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed'

    setTasks(prev =>
      prev.map(item =>
        item.id === task.id ? { ...item, status: nextStatus } : item
      )
    )
  }

  const handleDeleteTask = () => {
    if (!deleteTarget) return

    const deletedTitle = deleteTarget.title

    setTasks(prev => prev.filter(task => task.id !== deleteTarget.id))

    setDeleteTarget(null)

    showMessage(
      'success',
      'Task Deleted',
      `${deletedTitle} has been deleted successfully.`
    )
  }

  const formatDate = date => {
    if (!date) return ''

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const getDueLabel = date => {
    if (date < today) return 'Overdue'
    if (date === today) return 'Due Today'
    return 'Upcoming'
  }

  const getPriorityClass = priority => priority.toLowerCase()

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
              className='tasks-add-btn'
              onClick={openAddModal}
              whileHover={{ y: -3, scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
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
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.45 }}
                  whileHover={{
                    y: -7,
                    scale: 1.02,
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
                onChange={e => setSearchTerm(e.target.value)}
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
                onChange={e => setPriorityFilter(e.target.value)}
                aria-label='Filter by priority'
              >
                <option value='All'>All Priorities</option>
                <option value='High'>High Priority</option>
                <option value='Medium'>Medium Priority</option>
                <option value='Low'>Low Priority</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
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
                        transition: { duration: 0.22, ease: 'easeOut' }
                      }}
                    >
                      <button
                        type='button'
                        className={`task-check-btn ${
                          task.status === 'Completed' ? 'checked' : ''
                        }`}
                        onClick={() => toggleTaskStatus(task)}
                        aria-label={
                          task.status === 'Completed'
                            ? 'Mark as pending'
                            : 'Mark as completed'
                        }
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
                          <p className='task-description'>{task.description}</p>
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
                          aria-label='Edit task'
                          whileHover={{ y: -2, scale: 1.06 }}
                          whileTap={{ scale: 0.94 }}
                        >
                          <Pencil size={16} />
                        </motion.button>

                        <motion.button
                          type='button'
                          className='task-delete-btn'
                          onClick={() => setDeleteTarget(task)}
                          aria-label='Delete task'
                          whileHover={{ y: -2, scale: 1.06 }}
                          whileTap={{ scale: 0.94 }}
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
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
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

                  {!searchTerm &&
                    priorityFilter === 'All' &&
                    statusFilter === 'All' && (
                      <button className='tasks-add-btn' onClick={openAddModal}>
                        <Plus size={17} />
                        Add New Task
                      </button>
                    )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* ADD / EDIT MODAL */}
      <AnimatePresence>
        {showFormModal && (
          <motion.div
            className='tasks-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={e => {
              if (e.target === e.currentTarget) closeFormModal()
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
                      min={today}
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
                  >
                    Cancel
                  </button>

                  <button type='submit' className='tasks-submit-btn'>
                    {editingId ? 'Save Changes' : 'Create Task'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className='tasks-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={e => {
              if (e.target === e.currentTarget) setDeleteTarget(null)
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
                  className='tasks-cancel-btn'
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>

                <button className='tasks-danger-btn' onClick={handleDeleteTask}>
                  <Trash2 size={16} />
                  Delete Task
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
