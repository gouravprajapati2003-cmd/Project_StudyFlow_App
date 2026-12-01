import { useMemo, useState } from 'react'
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
  AlertTriangle
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import '../../styles/Subjects.css'

const initialSubjects = [
  {
    id: 1,
    name: 'Data Structures & Algorithms',
    code: 'CS301',
    teacher: 'Prof. Sharma',
    totalChapters: 12,
    completedChapters: 8,
    color: '#E97860'
  },
  {
    id: 2,
    name: 'Database Management',
    code: 'CS302',
    teacher: 'Prof. Verma',
    totalChapters: 10,
    completedChapters: 6,
    color: '#168F83'
  },
  {
    id: 3,
    name: 'JavaScript Programming',
    code: 'CS303',
    teacher: 'Prof. Mehta',
    totalChapters: 15,
    completedChapters: 12,
    color: '#D9A12E'
  },
  {
    id: 4,
    name: 'Computer Networks',
    code: 'CS304',
    teacher: 'Prof. Singh',
    totalChapters: 10,
    completedChapters: 4,
    color: '#8270D8'
  },
  {
    id: 5,
    name: 'Operating Systems',
    code: 'CS305',
    teacher: 'Prof. Gupta',
    totalChapters: 8,
    completedChapters: 5,
    color: '#3994CF'
  },
  {
    id: 6,
    name: 'Software Engineering',
    code: 'CS306',
    teacher: 'Prof. Kumar',
    totalChapters: 12,
    completedChapters: 9,
    color: '#D66B9C'
  }
]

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
  exit: { opacity: 0, scale: 0.88, y: 20, transition: { duration: 0.2 } }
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

const Subjects = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [subjects, setSubjects] = useState(initialSubjects)
  const [searchTerm, setSearchTerm] = useState('')
  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [subjectForm, setSubjectForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [messageModal, setMessageModal] = useState({
    open: false,
    type: 'success',
    title: '',
    message: ''
  })

  const filteredSubjects = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    return subjects.filter(
      subject =>
        subject.name.toLowerCase().includes(search) ||
        subject.code.toLowerCase().includes(search) ||
        subject.teacher.toLowerCase().includes(search)
    )
  }, [subjects, searchTerm])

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
    ? Math.round((completedChapters / totalChapters) * 100)
    : 0

  const openAddModal = () => {
    setEditingId(null)
    setSubjectForm({ ...emptyForm })
    setShowFormModal(true)
  }

  const openEditModal = subject => {
    setEditingId(subject.id)
    setSubjectForm({
      name: subject.name,
      code: subject.code,
      teacher: subject.teacher,
      totalChapters: String(subject.totalChapters),
      completedChapters: String(subject.completedChapters),
      color: subject.color
    })
    setShowFormModal(true)
  }

  const closeFormModal = () => {
    setShowFormModal(false)
    setEditingId(null)
    setSubjectForm({ ...emptyForm })
  }

  const handleSubjectChange = e => {
    const { name, value } = e.target
    setSubjectForm(prev => ({ ...prev, [name]: value }))
  }

  const showMessage = (type, title, message) => {
    setMessageModal({ open: true, type, title, message })
  }

  const closeMessageModal = () => {
    setMessageModal(prev => ({ ...prev, open: false }))
  }

  const handleSubjectSubmit = e => {
    e.preventDefault()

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
      id: editingId || Date.now(),
      name,
      code,
      teacher: teacher || 'Not Assigned',
      totalChapters: total,
      completedChapters: completed,
      color: subjectForm.color
    }

    if (editingId) {
      setSubjects(prev =>
        prev.map(subject => (subject.id === editingId ? subjectData : subject))
      )
      closeFormModal()
      showMessage(
        'success',
        'Subject Updated',
        `${name} has been updated successfully.`
      )
    } else {
      setSubjects(prev => [...prev, subjectData])
      closeFormModal()
      showMessage(
        'success',
        'Subject Added',
        `${name} has been added successfully.`
      )
    }
  }

  const handleDeleteSubject = () => {
    if (!deleteTarget) return

    const deletedName = deleteTarget.name
    setSubjects(prev => prev.filter(subject => subject.id !== deleteTarget.id))
    setDeleteTarget(null)
    showMessage(
      'success',
      'Subject Deleted',
      `${deletedName} has been deleted successfully.`
    )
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
              whileHover={{ y: -4, scale: 1.04, rotateX: 8 }}
              whileTap={{ scale: 0.94, y: 1 }}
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
                  initial={{ opacity: 0, y: 35, rotateX: -10 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ delay: 0.12 + index * 0.12, duration: 0.55 }}
                >
                  <motion.div
                    className={`subjects-stat-icon ${stat.color}`}
                    whileHover={{ rotate: 12, scale: 1.12 }}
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
                onChange={e => setSearchTerm(e.target.value)}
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
            <AnimatePresence mode='popLayout'>
              {filteredSubjects.length > 0 ? (
                filteredSubjects.map((subject, index) => {
                  const progress = Math.round(
                    (subject.completedChapters / subject.totalChapters) * 100
                  )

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
                          whileHover={{ rotateY: 180, scale: 1.12 }}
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
                          style={{ backgroundColor: subject.color }}
                        />
                      </div>

                      <div className='subject-card-footer'>
                        <span>
                          {subject.completedChapters} of {subject.totalChapters}{' '}
                          Chapters
                        </span>
                        <span style={{ color: subject.color }}>
                          {subject.totalChapters - subject.completedChapters}{' '}
                          left
                        </span>
                      </div>

                      <div className='subject-card-actions'>
                        <motion.button
                          type='button'
                          className='subject-edit-btn'
                          onClick={() => openEditModal(subject)}
                          whileHover={{ y: -3, scale: 1.04 }}
                          whileTap={{ scale: 0.94 }}
                        >
                          <Pencil size={15} />
                          Edit
                        </motion.button>

                        <motion.button
                          type='button'
                          className='subject-delete-btn'
                          onClick={() => setDeleteTarget(subject)}
                          whileHover={{ y: -3, scale: 1.04 }}
                          whileTap={{ scale: 0.94 }}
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
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <BookOpen size={38} />
                  <h3>No Subjects Found</h3>
                  <p>
                    {searchTerm
                      ? 'Try searching with another subject name or code.'
                      : 'Start by adding your first subject.'}
                  </p>

                  {!searchTerm && (
                    <button className='subjects-add-btn' onClick={openAddModal}>
                      <Plus size={17} />
                      Add Subject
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
            className='subjects-modal-overlay'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={e => {
              if (e.target === e.currentTarget) closeFormModal()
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
                  whileHover={{ rotate: 90, scale: 1.1 }}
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
                          setSubjectForm(prev => ({ ...prev, color }))
                        }
                        aria-label={`Select ${color}`}
                        aria-pressed={subjectForm.color === color}
                        whileHover={{ scale: 1.2, rotate: 12 }}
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
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {editingId ? 'Save Changes' : 'Add Subject'}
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
            onMouseDown={e => {
              if (e.target === e.currentTarget) setDeleteTarget(null)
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
                initial={{ rotate: -25, scale: 0.5 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 250 }}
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
                  className='subjects-cancel-btn'
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>

                <button
                  className='subjects-danger-btn'
                  onClick={handleDeleteSubject}
                >
                  <Trash2 size={16} />
                  Delete Subject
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
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 250, delay: 0.08 }}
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
                className='subjects-submit-btn subjects-message-btn'
                onClick={closeMessageModal}
                whileHover={{ y: -3, scale: 1.04 }}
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
