import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

import {
  Plus,
  Search,
  BookOpen,
  Clock3,
  GraduationCap,
  Pencil,
  Trash2,
  X,
  Users,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  WifiOff
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import API from '../../services/api'
import {
  saveSubjectsOffline,
  getSubjectsOffline
} from '../../services/offlineDB'
import '../../styles/Subjects.css'

const colorOptions = [
  '#E97860',
  '#168F83',
  '#D9A12E',
  '#8270D8',
  '#3994CF',
  '#D66B9C',
  '#6D8B5C',
  '#8C78A8'
]

const emptyForm = {
  name: '',
  code: '',
  teacher: '',
  totalChapters: '',
  completedChapters: '0',
  color: '#E97860'
}

const cardVariants = {
  hidden: { opacity: 0, y: 35, rotateX: -8, scale: 0.94 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
  },
  exit: {
    opacity: 0,
    scale: 0.88,
    y: 20,
    transition: { duration: 0.2 }
  }
}

const modalVariants = {
  hidden: { opacity: 0, scale: 0.82, y: 35, rotateX: -12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    rotateX: 0,
    transition: { type: 'spring', stiffness: 260, damping: 22 }
  },
  exit: {
    opacity: 0,
    scale: 0.88,
    y: 25,
    transition: { duration: 0.18 }
  }
}

// Get the currently logged-in account ID.
const getStoredAccountId = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('userData') || '{}')
    const user = stored.user || stored.data?.user || stored

    return String(user._id || user.id || user.userId || 'guest')
  } catch {
    return 'guest'
  }
}

// Normalize API data before using it in the UI.
const normalizeSubject = subject => ({
  ...subject,
  id: String(subject._id || subject.id),
  name: String(subject.name || ''),
  code: String(subject.code || ''),
  teacher: String(subject.teacher || 'Not Assigned'),
  totalChapters: Math.max(0, Number(subject.totalChapters) || 0),
  completedChapters: Math.max(0, Number(subject.completedChapters) || 0),
  color: subject.color || '#E97860'
})

const Subjects = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [subjects, setSubjects] = useState([])
  const [subjectsLoading, setSubjectsLoading] = useState(true)

  const [isOfflineMode, setIsOfflineMode] = useState(() => !navigator.onLine)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')

  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [subjectForm, setSubjectForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [accountId, setAccountId] = useState(getStoredAccountId)

  const [messageModal, setMessageModal] = useState({
    open: false,
    type: 'success',
    title: '',
    message: ''
  })

  // Show normal success/error messages.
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

  // Save the latest subjects in IndexedDB.
  const cacheSubjects = async (id, data) => {
    try {
      await saveSubjectsOffline(id, data)
    } catch (error) {
      console.error('Unable to cache subjects:', error)
    }
  }

  // Detect account changes from another browser tab.
  useEffect(() => {
    const syncAccount = event => {
      if (
        event.key === null ||
        event.key === 'userData' ||
        event.key === 'userToken'
      ) {
        setAccountId(getStoredAccountId())
      }
    }

    window.addEventListener('storage', syncAccount)

    return () => {
      window.removeEventListener('storage', syncAccount)
    }
  }, [])

  // Load subjects from API and use IndexedDB when offline.
  useEffect(() => {
    let isMounted = true

    const loadSubjects = async () => {
      setSubjects([])
      setSubjectsLoading(true)

      if (!navigator.onLine) {
        setIsOfflineMode(true)
      }

      try {
        const response = await API.get('/subjects')

        const fetchedSubjects = Array.isArray(response.data?.subjects)
          ? response.data.subjects
          : []

        if (!isMounted || getStoredAccountId() !== accountId) {
          return
        }

        const normalizedSubjects = fetchedSubjects.map(normalizeSubject)

        setSubjects(normalizedSubjects)
        setIsOfflineMode(false)

        await cacheSubjects(accountId, normalizedSubjects)
      } catch (error) {
        if (!isMounted || getStoredAccountId() !== accountId) {
          return
        }

        setIsOfflineMode(true)

        try {
          const cachedSubjects = await getSubjectsOffline(accountId)

          if (!isMounted || getStoredAccountId() !== accountId) {
            return
          }

          setSubjects(Array.isArray(cachedSubjects) ? cachedSubjects : [])
        } catch (cacheError) {
          console.error('Unable to read cached subjects:', cacheError)

          if (isMounted) {
            setSubjects([])
          }
        }
      } finally {
        if (isMounted && getStoredAccountId() === accountId) {
          setSubjectsLoading(false)
        }
      }
    }

    const handleOffline = () => {
      setIsOfflineMode(true)
    }

    const handleOnline = () => {
      loadSubjects()
    }

    loadSubjects()

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      isMounted = false
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [accountId])

  // Search subjects.
  const filteredSubjects = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    return subjects.filter(subject => {
      return (
        subject.name.toLowerCase().includes(search) ||
        subject.code.toLowerCase().includes(search) ||
        subject.teacher.toLowerCase().includes(search)
      )
    })
  }, [subjects, searchTerm])

  // Statistics.
  const totalSubjects = subjects.length

  const totalChapters = subjects.reduce(
    (sum, item) => sum + item.totalChapters,
    0
  )

  const completedChapters = subjects.reduce(
    (sum, item) => sum + item.completedChapters,
    0
  )

  const overallProgress = totalChapters
    ? Math.min(100, Math.round((completedChapters / totalChapters) * 100))
    : 0

  // Open add modal.
  const openAddModal = () => {
    if (isOfflineMode) return

    setEditingId(null)
    setSubjectForm({ ...emptyForm })
    setShowFormModal(true)
  }

  // Open edit modal.
  const openEditModal = subject => {
    if (isOfflineMode) return

    setEditingId(subject.id)

    setSubjectForm({
      name: subject.name,
      code: subject.code,
      teacher: subject.teacher === 'Not Assigned' ? '' : subject.teacher,
      totalChapters: String(subject.totalChapters),
      completedChapters: String(subject.completedChapters),
      color: subject.color
    })

    setShowFormModal(true)
  }

  // Close form modal.
  const closeFormModal = () => {
    setShowFormModal(false)
    setEditingId(null)
    setSubjectForm({ ...emptyForm })
  }

  // Handle form input.
  const handleSubjectChange = event => {
    const { name, value } = event.target

    setSubjectForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // Create or update subject.
  const handleSubjectSubmit = async event => {
    event.preventDefault()

    if (isOfflineMode || isSubmitting) return

    const name = subjectForm.name.trim()
    const code = subjectForm.code.trim().toUpperCase()
    const teacher = subjectForm.teacher.trim()

    const total = Number(subjectForm.totalChapters)
    const completed = Number(subjectForm.completedChapters)

    if (!name || !code || !subjectForm.totalChapters) {
      showMessage(
        'error',
        'Required Fields',
        'Please fill in all required subject details.'
      )
      return
    }

    if (!Number.isInteger(total) || total < 1) {
      showMessage(
        'error',
        'Invalid Chapters',
        'Total chapters must be at least 1.'
      )
      return
    }

    if (!Number.isInteger(completed) || completed < 0 || completed > total) {
      showMessage(
        'error',
        'Invalid Progress',
        'Completed chapters must be between 0 and total chapters.'
      )
      return
    }

    const duplicateCode = subjects.some(
      subject =>
        subject.code.toLowerCase() === code.toLowerCase() &&
        subject.id !== editingId
    )

    if (duplicateCode) {
      showMessage(
        'error',
        'Duplicate Subject Code',
        'This subject code already exists. Please use another code.'
      )
      return
    }

    const subjectData = {
      name,
      code,
      teacher: teacher || 'Not Assigned',
      totalChapters: total,
      completedChapters: completed,
      color: subjectForm.color
    }

    const requestAccountId = accountId
    const currentEditingId = editingId

    try {
      setIsSubmitting(true)

      if (currentEditingId) {
        const response = await API.put(
          `/subjects/${currentEditingId}`,
          subjectData
        )

        if (getStoredAccountId() !== requestAccountId) return

        const savedSubject = response.data?.subject

        if (!savedSubject) {
          throw new Error('The server did not return the updated subject.')
        }

        const normalizedSubject = normalizeSubject(savedSubject)

        const updatedSubjects = subjects.map(subject =>
          subject.id === currentEditingId ? normalizedSubject : subject
        )

        setSubjects(updatedSubjects)
        await cacheSubjects(requestAccountId, updatedSubjects)

        closeFormModal()

        showMessage(
          'success',
          'Subject Updated',
          `${name} has been updated successfully.`
        )
      } else {
        const response = await API.post('/subjects', subjectData)

        if (getStoredAccountId() !== requestAccountId) return

        const savedSubject = response.data?.subject

        if (!savedSubject) {
          throw new Error('The server did not return the created subject.')
        }

        const updatedSubjects = [...subjects, normalizeSubject(savedSubject)]

        setSubjects(updatedSubjects)
        await cacheSubjects(requestAccountId, updatedSubjects)

        closeFormModal()

        showMessage(
          'success',
          'Subject Added',
          `${name} has been added successfully.`
        )
      }
    } catch (error) {
      if (getStoredAccountId() === requestAccountId) {
        showMessage(
          'error',
          currentEditingId ? 'Update Failed' : 'Unable to Add Subject',
          error.response?.data?.message ||
            error.message ||
            'Something went wrong. Please try again.'
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete subject.
  const handleDeleteSubject = async () => {
    if (isOfflineMode || !deleteTarget || isDeleting) return

    const target = deleteTarget
    const deletedName = target.name
    const requestAccountId = accountId

    try {
      setIsDeleting(true)

      await API.delete(`/subjects/${target.id}`)

      if (getStoredAccountId() !== requestAccountId) return

      const updatedSubjects = subjects.filter(
        subject => subject.id !== target.id
      )

      setSubjects(updatedSubjects)
      await cacheSubjects(requestAccountId, updatedSubjects)

      setDeleteTarget(null)

      showMessage(
        'success',
        'Subject Deleted',
        `${deletedName} has been deleted successfully.`
      )
    } catch (error) {
      if (getStoredAccountId() === requestAccountId) {
        showMessage(
          'error',
          'Delete Failed',
          error.response?.data?.message ||
            'Unable to delete this subject. Please try again.'
        )
      }
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className='dashboard-layout'>
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='dashboard-content subjects-page'>
          {/* OFFLINE CONNECTION BANNER */}
          <AnimatePresence>
            {isOfflineMode && (
              <motion.div
                className='subjects-offline-notice'
                role='status'
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '13px 16px',
                  marginBottom: '20px',
                  borderRadius: '12px',
                  background: 'rgba(217, 161, 46, 0.12)',
                  border: '1px solid rgba(217, 161, 46, 0.3)',
                  color: 'var(--text-primary, inherit)'
                }}
              >
                <WifiOff size={18} style={{ flexShrink: 0 }} />

                <span>
                  You're offline. Your saved subjects are available in read-only
                  mode. Connect to the internet to make changes.
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PAGE HEADER */}
          <motion.div
            className='subjects-page-header'
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          >
            <div>
              <span className='section-eyebrow'>LEARNING SPACE</span>

              <h1>My Subjects</h1>

              <p>Organize your subjects and track your learning progress.</p>
            </div>

            <motion.button
              className='subjects-add-btn'
              onClick={openAddModal}
              disabled={isOfflineMode}
              whileHover={
                !isOfflineMode
                  ? {
                      y: -4,
                      scale: 1.04,
                      rotateX: 8
                    }
                  : {}
              }
              whileTap={
                !isOfflineMode
                  ? {
                      scale: 0.94,
                      y: 1
                    }
                  : {}
              }
              style={{
                opacity: isOfflineMode ? 0.55 : 1,
                cursor: isOfflineMode ? 'not-allowed' : 'pointer'
              }}
            >
              <Plus size={19} />
              Add Subject
            </motion.button>
          </motion.div>

          {/* STATISTICS */}
          <div className='subjects-stats-grid'>
            {[
              {
                label: 'Total Subjects',
                value: String(totalSubjects).padStart(2, '0'),
                icon: BookOpen,
                color: 'coral'
              },
              {
                label: 'Completed Chapters',
                value: `${completedChapters}/${totalChapters}`,
                icon: GraduationCap,
                color: 'teal'
              },
              {
                label: 'Overall Progress',
                value: `${overallProgress}%`,
                icon: Clock3,
                color: 'purple'
              }
            ].map((stat, index) => {
              const Icon = stat.icon

              return (
                <motion.div
                  className='subjects-stat-card'
                  key={stat.label}
                  initial={{
                    opacity: 0,
                    y: 35,
                    rotateX: -10
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    rotateX: 0
                  }}
                  transition={{
                    delay: 0.12 + index * 0.12,
                    duration: 0.55
                  }}
                >
                  <motion.div
                    className={`subjects-stat-icon ${stat.color}`}
                    whileHover={{
                      rotate: 12,
                      scale: 1.12
                    }}
                  >
                    <Icon size={21} />
                  </motion.div>

                  <span>{stat.label}</span>
                  <h3>{stat.value}</h3>
                </motion.div>
              )
            })}
          </div>

          {/* SEARCH */}
          <motion.div
            className='subjects-toolbar'
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <div className='subjects-search-wrapper'>
              <Search size={19} />

              <input
                type='search'
                placeholder='Search by subject, code or teacher...'
                value={searchTerm}
                onChange={event => setSearchTerm(event.target.value)}
              />

              {searchTerm && (
                <button
                  type='button'
                  className='subjects-search-clear'
                  onClick={() => setSearchTerm('')}
                  aria-label='Clear search'
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <span className='subjects-result-count'>
              {filteredSubjects.length} Subjects
            </span>
          </motion.div>

          {/* SUBJECT CARDS */}
          <div className='subjects-grid'>
            {subjectsLoading ? (
              <motion.div
                className='subjects-empty'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <BookOpen size={34} />
                <h3>Loading Subjects...</h3>
                <p>Please wait while we fetch your subjects.</p>
              </motion.div>
            ) : (
              <AnimatePresence mode='popLayout'>
                {filteredSubjects.length > 0 ? (
                  filteredSubjects.map((subject, index) => {
                    const progress = subject.totalChapters
                      ? Math.min(
                          100,
                          Math.round(
                            (subject.completedChapters /
                              subject.totalChapters) *
                              100
                          )
                        )
                      : 0

                    return (
                      <motion.div
                        className='subject-card'
                        key={subject.id}
                        layout
                        variants={cardVariants}
                        initial='hidden'
                        animate='visible'
                        exit='exit'
                        transition={{
                          delay: index * 0.07,
                          layout: { duration: 0.35 }
                        }}
                        style={{
                          transformPerspective: 1000,
                          transformStyle: 'preserve-3d'
                        }}
                      >
                        <div className='subject-card-top'>
                          <motion.div
                            className='subject-icon'
                            style={{
                              backgroundColor: `${subject.color}18`,
                              color: subject.color
                            }}
                            whileHover={{
                              rotateY: 180,
                              scale: 1.12
                            }}
                            transition={{ duration: 0.45 }}
                          >
                            <BookOpen size={23} />
                          </motion.div>

                          <span className='subject-code'>{subject.code}</span>
                        </div>

                        <h3>{subject.name}</h3>

                        <div className='subject-teacher'>
                          <Users size={14} />
                          <span>{subject.teacher}</span>
                        </div>

                        <div className='subject-progress-info'>
                          <span>Chapter Progress</span>
                          <strong>{progress}%</strong>
                        </div>

                        <div className='subject-progress-track'>
                          <motion.div
                            className='subject-progress-fill'
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{
                              duration: 1.1,
                              delay: 0.25 + index * 0.08,
                              ease: 'easeOut'
                            }}
                            style={{
                              backgroundColor: subject.color
                            }}
                          />
                        </div>

                        <div className='subject-card-footer'>
                          <span>
                            {subject.completedChapters} of{' '}
                            {subject.totalChapters} Chapters
                          </span>

                          <span style={{ color: subject.color }}>
                            {Math.max(
                              0,
                              subject.totalChapters - subject.completedChapters
                            )}{' '}
                            left
                          </span>
                        </div>

                        <div className='subject-card-actions'>
                          <motion.button
                            type='button'
                            className='subject-edit-btn'
                            onClick={() => openEditModal(subject)}
                            disabled={isOfflineMode}
                            whileHover={
                              !isOfflineMode
                                ? {
                                    y: -3,
                                    scale: 1.04
                                  }
                                : {}
                            }
                            whileTap={
                              !isOfflineMode
                                ? {
                                    scale: 0.94
                                  }
                                : {}
                            }
                            style={{
                              opacity: isOfflineMode ? 0.5 : 1,
                              cursor: isOfflineMode ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <Pencil size={15} />
                            Edit
                          </motion.button>

                          <motion.button
                            type='button'
                            className='subject-delete-btn'
                            onClick={() =>
                              !isOfflineMode && setDeleteTarget(subject)
                            }
                            disabled={isOfflineMode}
                            whileHover={
                              !isOfflineMode
                                ? {
                                    y: -3,
                                    scale: 1.04
                                  }
                                : {}
                            }
                            whileTap={
                              !isOfflineMode
                                ? {
                                    scale: 0.94
                                  }
                                : {}
                            }
                            style={{
                              opacity: isOfflineMode ? 0.5 : 1,
                              cursor: isOfflineMode ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <Trash2 size={15} />
                            Delete
                          </motion.button>
                        </div>
                      </motion.div>
                    )
                  })
                ) : (
                  <motion.div
                    className='subjects-empty'
                    initial={{
                      opacity: 0,
                      scale: 0.9,
                      y: 20
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: 0
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.9
                    }}
                  >
                    <BookOpen size={38} />

                    <h3>No Subjects Found</h3>

                    <p>
                      {searchTerm
                        ? 'Try searching with another subject name or code.'
                        : isOfflineMode
                        ? 'No saved subjects are available offline.'
                        : 'Start by adding your first subject.'}
                    </p>

                    {!searchTerm && !isOfflineMode && (
                      <button
                        className='subjects-add-btn'
                        onClick={openAddModal}
                      >
                        <Plus size={17} />
                        Add Subject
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
        {showFormModal && (
          <motion.div
            className='subjects-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                closeFormModal()
              }
            }}
          >
            <motion.div
              className='subjects-modal'
              variants={modalVariants}
              initial='hidden'
              animate='visible'
              exit='exit'
              style={{ transformPerspective: 1000 }}
            >
              <div className='subjects-modal-header'>
                <div>
                  <h2>{editingId ? 'Edit Subject' : 'Add New Subject'}</h2>

                  <p>
                    {editingId
                      ? 'Update your subject details.'
                      : 'Enter the details of your new subject.'}
                  </p>
                </div>

                <motion.button
                  type='button'
                  className='subjects-modal-close'
                  onClick={closeFormModal}
                  aria-label='Close modal'
                  whileHover={{
                    rotate: 90,
                    scale: 1.1
                  }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X size={20} />
                </motion.button>
              </div>

              <form className='subjects-form' onSubmit={handleSubjectSubmit}>
                <div className='subjects-form-group'>
                  <label>
                    Subject Name <span>*</span>
                  </label>

                  <input
                    type='text'
                    name='name'
                    placeholder='e.g. Data Structures'
                    value={subjectForm.name}
                    onChange={handleSubjectChange}
                    maxLength={80}
                    required
                  />
                </div>

                <div className='subjects-form-row'>
                  <div className='subjects-form-group'>
                    <label>
                      Subject Code <span>*</span>
                    </label>

                    <input
                      type='text'
                      name='code'
                      placeholder='e.g. CS301'
                      value={subjectForm.code}
                      onChange={handleSubjectChange}
                      maxLength={20}
                      required
                    />
                  </div>

                  <div className='subjects-form-group'>
                    <label>Teacher Name</label>

                    <input
                      type='text'
                      name='teacher'
                      placeholder='Teacher name'
                      value={subjectForm.teacher}
                      onChange={handleSubjectChange}
                      maxLength={60}
                    />
                  </div>
                </div>

                <div className='subjects-form-row'>
                  <div className='subjects-form-group'>
                    <label>
                      Total Chapters <span>*</span>
                    </label>

                    <input
                      type='number'
                      name='totalChapters'
                      placeholder='e.g. 12'
                      min='1'
                      step='1'
                      value={subjectForm.totalChapters}
                      onChange={handleSubjectChange}
                      required
                    />
                  </div>

                  <div className='subjects-form-group'>
                    <label>Completed Chapters</label>

                    <input
                      type='number'
                      name='completedChapters'
                      min='0'
                      step='1'
                      value={subjectForm.completedChapters}
                      onChange={handleSubjectChange}
                    />
                  </div>
                </div>

                <div className='subjects-form-group'>
                  <label>Choose Subject Color</label>

                  <div className='subjects-color-options'>
                    {colorOptions.map(color => (
                      <motion.button
                        key={color}
                        type='button'
                        className={`subjects-color-option ${
                          subjectForm.color === color ? 'selected' : ''
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() =>
                          setSubjectForm(prev => ({
                            ...prev,
                            color
                          }))
                        }
                        aria-label={`Select ${color}`}
                        aria-pressed={subjectForm.color === color}
                        whileHover={{
                          scale: 1.2,
                          rotate: 12
                        }}
                        whileTap={{ scale: 0.85 }}
                      />
                    ))}
                  </div>
                </div>

                <div className='subjects-form-actions'>
                  <motion.button
                    type='button'
                    className='subjects-cancel-btn'
                    onClick={closeFormModal}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    Cancel
                  </motion.button>

                  <motion.button
                    type='submit'
                    className='subjects-submit-btn'
                    disabled={isSubmitting || isOfflineMode}
                    whileHover={{
                      y: -3,
                      scale: 1.03
                    }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {isSubmitting
                      ? 'Saving...'
                      : editingId
                      ? 'Save Changes'
                      : 'Add Subject'}
                  </motion.button>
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
            className='subjects-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setDeleteTarget(null)
              }
            }}
          >
            <motion.div
              className='subjects-confirm-modal'
              variants={modalVariants}
              initial='hidden'
              animate='visible'
              exit='exit'
            >
              <motion.div
                className='subjects-confirm-icon'
                initial={{
                  rotate: -25,
                  scale: 0.5
                }}
                animate={{
                  rotate: 0,
                  scale: 1
                }}
                transition={{
                  type: 'spring',
                  stiffness: 250
                }}
              >
                <AlertTriangle size={25} />
              </motion.div>

              <h2>Delete Subject?</h2>

              <p>
                Are you sure you want to delete{' '}
                <strong>{deleteTarget.name}</strong>? This action cannot be
                undone.
              </p>

              <div className='subjects-form-actions'>
                <button
                  type='button'
                  className='subjects-cancel-btn'
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>

                <button
                  type='button'
                  className='subjects-danger-btn'
                  onClick={handleDeleteSubject}
                  disabled={isDeleting || isOfflineMode}
                >
                  <Trash2 size={16} />

                  {isDeleting ? 'Deleting...' : 'Delete Subject'}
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
            className='subjects-modal-overlay subjects-message-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className='subjects-confirm-modal subjects-message-modal'
              variants={modalVariants}
              initial='hidden'
              animate='visible'
              exit='exit'
            >
              <motion.div
                className={`subjects-message-icon ${messageModal.type}`}
                initial={{
                  scale: 0,
                  rotate: -30
                }}
                animate={{
                  scale: 1,
                  rotate: 0
                }}
                transition={{
                  type: 'spring',
                  stiffness: 250,
                  delay: 0.08
                }}
              >
                {messageModal.type === 'success' ? (
                  <CheckCircle2 size={27} />
                ) : (
                  <AlertCircle size={27} />
                )}
              </motion.div>

              <h2>{messageModal.title}</h2>

              <p>{messageModal.message}</p>

              <motion.button
                type='button'
                className='subjects-submit-btn subjects-message-btn'
                onClick={closeMessageModal}
                whileHover={{
                  y: -3,
                  scale: 1.04
                }}
                whileTap={{ scale: 0.95 }}
              >
                Okay
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Subjects
