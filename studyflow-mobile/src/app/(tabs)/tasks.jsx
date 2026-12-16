import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAppTheme } from '../../context/ThemeContext'
import API from '../../services/api'
import {
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  CheckCircle2,
  Circle,
  CalendarDays,
  Flag,
  ClipboardList,
  Clock3,
  ListTodo
} from 'lucide-react-native'

const coral = '#E97860'
const teal = '#168F83'

const priorities = [
  { label: 'Low', color: '#168F83' },
  { label: 'Medium', color: '#D69A45' },
  { label: 'High', color: '#E05252' }
]

const statuses = ['Pending', 'In Progress', 'Completed']

// Backend YYYY-MM-DD -> Display DD/MM/YYYY
const formatDate = value => {
  if (!value) return ''

  const date = String(value).slice(0, 10)
  const parts = date.split('-')

  if (parts.length !== 3) return ''

  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

// Display DD/MM/YYYY -> Backend YYYY-MM-DD
const convertDateToISO = value => {
  const parts = value.split('/')

  if (parts.length !== 3) return ''

  const [day, month, year] = parts

  return `${year}-${month}-${day}`
}

// Only allow numbers and automatically insert /
const formatDateInput = value => {
  const digits = value.replace(/\D/g, '').slice(0, 8)

  if (digits.length <= 2) return digits

  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

const isValidDate = value => {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return false

  const [day, month, year] = value.split('/').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

const normalizeTask = task => ({
  ...task,
  id: task._id || task.id,
  title: task.title || '',
  subject: task.subject || '',
  description: task.description || '',
  dueDate: formatDate(task.dueDate),
  priority: task.priority || 'Medium',
  status: task.status || 'Pending',
  completed: task.status === 'Completed'
})

export default function TasksScreen () {
  const { isDark, colors } = useAppTheme()

  const styles = useMemo(() => createStyles(), [])

  const bg = colors.background
  const card = colors.card
  const text = colors.text
  const muted = colors.muted
  const border = colors.border
  const inputBg = colors.soft

  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const [modalVisible, setModalVisible] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [status, setStatus] = useState('Pending')
  const [dueDate, setDueDate] = useState('')

  useEffect(() => {
    fetchTasks()
  }, [])

  const getErrorMessage = error =>
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.'

  const fetchTasks = async () => {
    try {
      const response = await API.get('/tasks')
      setTasks((response.data.tasks || []).map(normalizeTask))
    } catch (error) {
      Alert.alert('Error', getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const completedCount = tasks.filter(
    task => task.status === 'Completed'
  ).length

  const pendingCount = tasks.filter(task => task.status !== 'Completed').length

  const highPriorityCount = tasks.filter(
    task => task.priority === 'High' && task.status !== 'Completed'
  ).length

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const keyword = search.toLowerCase()

      const matchesSearch =
        task.title.toLowerCase().includes(keyword) ||
        task.subject.toLowerCase().includes(keyword) ||
        task.description.toLowerCase().includes(keyword)

      const matchesFilter =
        filter === 'All' ||
        (filter === 'Pending' && task.status === 'Pending') ||
        (filter === 'Completed' && task.status === 'Completed') ||
        (filter === 'High' &&
          task.priority === 'High' &&
          task.status !== 'Completed')

      return matchesSearch && matchesFilter
    })
  }, [tasks, search, filter])

  const resetForm = () => {
    setTitle('')
    setSubject('')
    setDescription('')
    setPriority('Medium')
    setStatus('Pending')
    setDueDate('')
    setEditingId(null)
  }

  const closeModal = () => {
    if (saving) return
    setModalVisible(false)
    resetForm()
  }

  const openAddModal = () => {
    resetForm()
    setModalVisible(true)
  }

  const openEditModal = task => {
    setEditingId(task.id)
    setTitle(task.title)
    setSubject(task.subject)
    setDescription(task.description)
    setPriority(task.priority)
    setStatus(task.status)
    setDueDate(task.dueDate)
    setModalVisible(true)
  }

  const saveTask = async () => {
    if (saving) return

    if (!title.trim()) {
      Alert.alert('Missing Information', 'Please enter a task title.')
      return
    }

    if (!subject.trim()) {
      Alert.alert('Missing Information', 'Please enter a subject.')
      return
    }

    if (!dueDate.trim() || !isValidDate(dueDate.trim())) {
      Alert.alert(
        'Invalid Due Date',
        'Please enter a valid date in DD/MM/YYYY format.'
      )
      return
    }

    if (!statuses.includes(status)) {
      Alert.alert('Invalid Status', 'Please select a valid task status.')
      return
    }

    const taskData = {
      title: title.trim(),
      subject: subject.trim(),
      description: description.trim(),
      dueDate: convertDateToISO(dueDate.trim()),
      priority,
      status
    }

    try {
      setSaving(true)

      if (editingId) {
        const response = await API.put(`/tasks/${editingId}`, taskData)
        const updatedTask = normalizeTask(response.data.task)

        setTasks(previous =>
          previous.map(task => (task.id === editingId ? updatedTask : task))
        )
      } else {
        const response = await API.post('/tasks', taskData)
        const newTask = normalizeTask(response.data.task)

        setTasks(previous => [newTask, ...previous])
      }

      setModalVisible(false)
      resetForm()
    } catch (error) {
      Alert.alert('Unable to Save Task', getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const toggleTask = async task => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed'

    try {
      const response = await API.put(`/tasks/${task.id}`, {
        status: nextStatus
      })

      const updatedTask = normalizeTask(response.data.task)

      setTasks(previous =>
        previous.map(item => (item.id === task.id ? updatedTask : item))
      )
    } catch (error) {
      Alert.alert('Unable to Update Task', getErrorMessage(error))
    }
  }

  const handleDeleteTask = (id, taskTitle) => {
    Alert.alert(
      'Delete Task',
      `Are you sure you want to delete "${taskTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteTask(id)
        }
      ]
    )
  }

  const deleteTask = async id => {
    try {
      setDeletingId(id)
      await API.delete(`/tasks/${id}`)

      setTasks(previous => previous.filter(task => task.id !== id))
    } catch (error) {
      Alert.alert('Unable to Delete Task', getErrorMessage(error))
    } finally {
      setDeletingId(null)
    }
  }

  const getPriorityColor = value =>
    priorities.find(item => item.label === value)?.color || muted

  const renderTask = task => {
    const priorityColor = getPriorityColor(task.priority)
    const completed = task.status === 'Completed'

    return (
      <View
        key={task.id}
        style={[
          styles.taskCard,
          { backgroundColor: card, borderColor: border },
          completed && styles.completedCard
        ]}
      >
        <View style={styles.taskTop}>
          <TouchableOpacity
            onPress={() => toggleTask(task)}
            style={styles.checkButton}
            disabled={deletingId === task.id}
          >
            {completed ? (
              <CheckCircle2 size={24} color={teal} />
            ) : (
              <Circle size={24} color={muted} />
            )}
          </TouchableOpacity>

          <View style={styles.taskMain}>
            <Text
              style={[
                styles.taskTitle,
                { color: text },
                completed && styles.completedText
              ]}
            >
              {task.title}
            </Text>

            <Text style={[styles.taskDescription, { color: muted }]}>
              {task.subject}
            </Text>

            {!!task.description && (
              <Text
                style={[styles.taskDescription, { color: muted }]}
                numberOfLines={2}
              >
                {task.description}
              </Text>
            )}

            <View style={styles.taskMeta}>
              <View
                style={[
                  styles.priorityBadge,
                  { backgroundColor: priorityColor + '20' }
                ]}
              >
                <Flag size={12} color={priorityColor} />
                <Text style={[styles.priorityText, { color: priorityColor }]}>
                  {task.priority}
                </Text>
              </View>

              <View style={styles.dateInfo}>
                <CalendarDays size={13} color={muted} />
                <Text style={[styles.dateText, { color: muted }]}>
                  {task.dueDate}
                </Text>
              </View>
            </View>

            <Text style={[styles.dateText, { color: muted, marginTop: 7 }]}>
              {task.status}
            </Text>
          </View>

          <View style={styles.taskActions}>
            <TouchableOpacity
              onPress={() => openEditModal(task)}
              style={styles.actionButton}
              disabled={deletingId === task.id}
            >
              <Pencil size={16} color={teal} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleDeleteTask(task.id, task.title)}
              style={styles.actionButton}
              disabled={deletingId === task.id}
            >
              {deletingId === task.id ? (
                <ActivityIndicator size='small' color='#E05252' />
              ) : (
                <Trash2 size={16} color='#E05252' />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {completed && (
          <View style={styles.completedLabel}>
            <CheckCircle2 size={13} color={teal} />
            <Text style={styles.completedLabelText}>Completed</Text>
          </View>
        )}
      </View>
    )
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color={coral} />
          <Text style={{ color: muted, marginTop: 12 }}>Loading tasks...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.heading, { color: text }]}>My Tasks</Text>
            <Text style={[styles.subheading, { color: muted }]}>
              Stay focused and get things done
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={openAddModal}
            activeOpacity={0.85}
          >
            <Plus size={19} color='#FFFFFF' />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: card, borderColor: border }
            ]}
          >
            <View style={styles.statIconCoral}>
              <ListTodo size={20} color={coral} />
            </View>
            <Text style={[styles.statNumber, { color: text }]}>
              {tasks.length}
            </Text>
            <Text style={[styles.statLabel, { color: muted }]}>
              Total Tasks
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: card, borderColor: border }
            ]}
          >
            <View style={styles.statIconOrange}>
              <Clock3 size={20} color='#D69A45' />
            </View>
            <Text style={[styles.statNumber, { color: text }]}>
              {pendingCount}
            </Text>
            <Text style={[styles.statLabel, { color: muted }]}>Pending</Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: card, borderColor: border }
            ]}
          >
            <View style={styles.statIconTeal}>
              <CheckCircle2 size={20} color={teal} />
            </View>
            <Text style={[styles.statNumber, { color: text }]}>
              {completedCount}
            </Text>
            <Text style={[styles.statLabel, { color: muted }]}>Completed</Text>
          </View>
        </View>

        <View
          style={[
            styles.focusCard,
            { backgroundColor: isDark ? '#302723' : '#F4E9E3' }
          ]}
        >
          <View style={styles.focusTop}>
            <View>
              <Text style={[styles.focusTitle, { color: text }]}>
                Today's Focus
              </Text>
              <Text style={[styles.focusSubtitle, { color: muted }]}>
                {pendingCount} tasks waiting for you
              </Text>
            </View>
            <View style={styles.focusIcon}>
              <Flag size={25} color={coral} />
            </View>
          </View>

          <View
            style={[
              styles.focusTrack,
              { backgroundColor: isDark ? '#493B35' : '#E7D8D0' }
            ]}
          >
            <View
              style={[
                styles.focusFill,
                {
                  width: `${
                    tasks.length ? (completedCount / tasks.length) * 100 : 0
                  }%`
                }
              ]}
            />
          </View>

          <Text style={[styles.focusProgress, { color: muted }]}>
            {completedCount} of {tasks.length} tasks completed
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: text }]}>
              Task List
            </Text>
            <Text style={[styles.sectionSubtitle, { color: muted }]}>
              Manage your daily work
            </Text>
          </View>
          <Text style={styles.highPriority}>
            {highPriorityCount} High Priority
          </Text>
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: card, borderColor: border }
          ]}
        >
          <Search size={19} color={muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder='Search tasks...'
            placeholderTextColor={muted}
            style={[styles.searchInput, { color: text }]}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={18} color={muted} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {['All', 'Pending', 'Completed', 'High'].map(item => {
            const active = filter === item

            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                style={[
                  styles.filterButton,
                  {
                    backgroundColor: active ? coral : card,
                    borderColor: active ? coral : border
                  }
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : muted }
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {filteredTasks.length > 0 ? (
          filteredTasks.map(renderTask)
        ) : (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: card, borderColor: border }
            ]}
          >
            <ClipboardList size={40} color={muted} />
            <Text style={[styles.emptyTitle, { color: text }]}>
              No Tasks Found
            </Text>
            <Text style={[styles.emptyText, { color: muted }]}>
              {search
                ? 'Try another search keyword.'
                : 'No tasks in this category. Add a new task to get started.'}
            </Text>

            {filter === 'All' && !search && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={openAddModal}
              >
                <Plus size={17} color='#FFFFFF' />
                <Text style={styles.addButtonText}>Add Task</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View
          style={[
            styles.tipCard,
            { backgroundColor: isDark ? '#302723' : '#F1EDEB' }
          ]}
        >
          <Text style={[styles.tipTitle, { color: text }]}>
            💡 Productivity Tip
          </Text>
          <Text style={[styles.tipText, { color: muted }]}>
            Start with your highest priority task. Completing one important task
            is better than starting many tasks together.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType='slide'
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: card }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: text }]}>
                  {editingId ? 'Edit Task' : 'Add New Task'}
                </Text>
                <Text style={[styles.modalSubtitle, { color: muted }]}>
                  Plan your next activity
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: inputBg }]}
                onPress={closeModal}
                disabled={saving}
              >
                <X size={20} color={text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.inputLabel, { color: text }]}>
                Task Title *
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder='e.g. Complete DSA assignment'
                placeholderTextColor={muted}
                maxLength={120}
                style={[
                  styles.input,
                  {
                    backgroundColor: inputBg,
                    color: text,
                    borderColor: border
                  }
                ]}
              />

              <Text style={[styles.inputLabel, { color: text }]}>
                Subject *
              </Text>
              <TextInput
                value={subject}
                onChangeText={setSubject}
                placeholder='e.g. Data Structures'
                placeholderTextColor={muted}
                maxLength={80}
                style={[
                  styles.input,
                  {
                    backgroundColor: inputBg,
                    color: text,
                    borderColor: border
                  }
                ]}
              />

              <Text style={[styles.inputLabel, { color: text }]}>
                Description
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder='Add task details...'
                placeholderTextColor={muted}
                multiline
                style={[
                  styles.input,
                  styles.descriptionInput,
                  {
                    backgroundColor: inputBg,
                    color: text,
                    borderColor: border
                  }
                ]}
              />

              <Text style={[styles.inputLabel, { color: text }]}>Priority</Text>
              <View style={styles.priorityRow}>
                {priorities.map(item => {
                  const active = priority === item.label

                  return (
                    <TouchableOpacity
                      key={item.label}
                      onPress={() => setPriority(item.label)}
                      style={[
                        styles.priorityOption,
                        {
                          backgroundColor: active ? item.color + '20' : inputBg,
                          borderColor: active ? item.color : border
                        }
                      ]}
                    >
                      <Flag size={14} color={item.color} />
                      <Text
                        style={[
                          styles.priorityOptionText,
                          { color: item.color }
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <Text style={[styles.inputLabel, { color: text }]}>Status</Text>
              <View style={styles.priorityRow}>
                {statuses.map(item => {
                  const active = status === item

                  return (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setStatus(item)}
                      style={[
                        styles.priorityOption,
                        {
                          backgroundColor: active ? teal + '20' : inputBg,
                          borderColor: active ? teal : border
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityOptionText,
                          { color: active ? teal : muted }
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <Text style={[styles.inputLabel, { color: text }]}>
                Due Date *
              </Text>
              <TextInput
                value={dueDate}
                onChangeText={value => setDueDate(formatDateInput(value))}
                placeholder='DD/MM/YYYY'
                placeholderTextColor={muted}
                keyboardType='number-pad'
                maxLength={10}
                style={[
                  styles.input,
                  {
                    backgroundColor: inputBg,
                    color: text,
                    borderColor: border
                  }
                ]}
              />
              <Text style={[styles.dateHint, { color: muted }]}>
                Enter date as DD/MM/YYYY (e.g. 16/12/2026)
              </Text>

              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                onPress={saveTask}
                activeOpacity={0.85}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color='#FFFFFF' />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingId ? 'Update Task' : 'Save Task'}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function createStyles () {
  return StyleSheet.create({
    safeArea: { flex: 1 },
    container: { padding: 20, paddingBottom: 35 },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center'
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 22
    },
    heading: { fontSize: 27, fontWeight: '900' },
    subheading: { fontSize: 13, marginTop: 5 },
    addButton: {
      backgroundColor: coral,
      paddingHorizontal: 16,
      height: 43,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6
    },
    addButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800'
    },
    statsRow: { flexDirection: 'row', gap: 9, marginBottom: 17 },
    statCard: {
      flex: 1,
      borderWidth: 1,
      borderRadius: 15,
      padding: 12,
      alignItems: 'center'
    },
    statIconCoral: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: '#E9786020',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8
    },
    statIconOrange: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: '#D69A4520',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8
    },
    statIconTeal: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: '#168F8320',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8
    },
    statNumber: { fontSize: 21, fontWeight: '900' },
    statLabel: { fontSize: 10, marginTop: 3, fontWeight: '600' },
    focusCard: { padding: 17, borderRadius: 17, marginBottom: 26 },
    focusTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    focusTitle: { fontSize: 16, fontWeight: '900' },
    focusSubtitle: { fontSize: 11, marginTop: 5 },
    focusIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: '#E9786020',
      alignItems: 'center',
      justifyContent: 'center'
    },
    focusTrack: {
      height: 8,
      borderRadius: 10,
      overflow: 'hidden',
      marginTop: 17
    },
    focusFill: {
      height: '100%',
      backgroundColor: teal,
      borderRadius: 10
    },
    focusProgress: { fontSize: 11, marginTop: 8 },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14
    },
    sectionTitle: { fontSize: 20, fontWeight: '900' },
    sectionSubtitle: { fontSize: 12, marginTop: 4 },
    highPriority: {
      color: '#E05252',
      fontSize: 11,
      fontWeight: '800'
    },
    searchBox: {
      height: 48,
      borderRadius: 13,
      borderWidth: 1,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      marginBottom: 13,
      gap: 10
    },
    searchInput: { flex: 1, fontSize: 13 },
    filterRow: { gap: 8, paddingBottom: 15 },
    filterButton: {
      paddingHorizontal: 17,
      paddingVertical: 9,
      borderRadius: 10,
      borderWidth: 1
    },
    filterText: { fontSize: 12, fontWeight: '800' },
    taskCard: {
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      marginBottom: 12
    },
    completedCard: { opacity: 0.75 },
    taskTop: {
      flexDirection: 'row',
      alignItems: 'flex-start'
    },
    checkButton: { paddingTop: 2, paddingRight: 10 },
    taskMain: { flex: 1 },
    taskTitle: {
      fontSize: 14,
      fontWeight: '800',
      lineHeight: 20
    },
    completedText: {
      textDecorationLine: 'line-through',
      textDecorationColor: '#168F83',
      fontWeight: '900'
    },
    taskDescription: {
      fontSize: 11,
      marginTop: 5,
      lineHeight: 16
    },
    taskMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 11,
      marginTop: 11
    },
    priorityBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 7
    },
    priorityText: { fontSize: 10, fontWeight: '800' },
    dateInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5
    },
    dateText: { fontSize: 10 },
    taskActions: {
      marginLeft: 5,
      alignItems: 'center',
      gap: 8
    },
    actionButton: {
      width: 28,
      height: 28,
      alignItems: 'center',
      justifyContent: 'center'
    },
    completedLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: '#168F8330'
    },
    completedLabelText: {
      color: teal,
      fontSize: 11,
      fontWeight: '800'
    },
    emptyState: {
      padding: 28,
      borderRadius: 17,
      borderWidth: 1,
      alignItems: 'center',
      marginTop: 5
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '800',
      marginTop: 13
    },
    emptyText: {
      fontSize: 12,
      textAlign: 'center',
      marginTop: 7,
      lineHeight: 18
    },
    emptyAddButton: {
      backgroundColor: coral,
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 11,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 17
    },
    tipCard: {
      padding: 16,
      borderRadius: 15,
      marginTop: 12
    },
    tipTitle: {
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 7
    },
    tipText: { fontSize: 12, lineHeight: 19 },
    modalOverlay: {
      flex: 1,
      backgroundColor: '#00000080',
      justifyContent: 'flex-end'
    },
    modalContent: {
      borderTopLeftRadius: 25,
      borderTopRightRadius: 25,
      padding: 21,
      paddingBottom: 30,
      maxHeight: '90%'
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20
    },
    modalTitle: { fontSize: 21, fontWeight: '900' },
    modalSubtitle: { fontSize: 12, marginTop: 4 },
    closeButton: {
      width: 37,
      height: 37,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center'
    },
    inputLabel: {
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 8,
      marginTop: 12
    },
    input: {
      minHeight: 47,
      borderWidth: 1,
      borderRadius: 11,
      paddingHorizontal: 13,
      fontSize: 13
    },
    descriptionInput: {
      height: 75,
      paddingTop: 12,
      textAlignVertical: 'top'
    },
    dateHint: {
      fontSize: 10,
      marginTop: 6,
      marginLeft: 3
    },
    priorityRow: {
      flexDirection: 'row',
      gap: 9
    },
    priorityOption: {
      flex: 1,
      minHeight: 43,
      borderRadius: 10,
      borderWidth: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5
    },
    priorityOptionText: {
      fontSize: 12,
      fontWeight: '800'
    },
    saveButton: {
      height: 49,
      backgroundColor: coral,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 24,
      marginBottom: 8
    },
    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '900'
    }
  })
}
