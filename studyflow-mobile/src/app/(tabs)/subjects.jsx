import { useCallback, useEffect, useMemo, useState } from 'react'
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
  BookOpen,
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Clock3,
  Target,
  CheckCircle2,
  BookMarked
} from 'lucide-react-native'

const coral = '#E97860'
const teal = '#168F83'

const subjectColors = [
  '#E97860',
  '#168F83',
  '#7189D9',
  '#B17ACB',
  '#D69A45',
  '#4E9DA8'
]

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback

const normalizeSubject = subject => ({
  id: subject._id || subject.id,
  name: subject.name || '',
  code: subject.code || '',
  teacher: subject.teacher || 'Not Assigned',
  totalChapters: Number(subject.totalChapters || 0),
  completedChapters: Number(subject.completedChapters || 0),
  color: subject.color || coral
})

export default function SubjectsScreen () {
  const { colors: themeColors } = useAppTheme()

  const colors = {
    background: themeColors.background,
    card: themeColors.card,
    text: themeColors.text,
    muted: themeColors.muted,
    border: themeColors.border,
    soft: themeColors.soft
  }

  const styles = createStyles(colors)

  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [search, setSearch] = useState('')
  const [modalVisible, setModalVisible] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [teacher, setTeacher] = useState('')
  const [totalChapters, setTotalChapters] = useState('')
  const [completedChapters, setCompletedChapters] = useState('')
  const [selectedColor, setSelectedColor] = useState(coral)

  const fetchSubjects = useCallback(async () => {
    try {
      const response = await API.get('/subjects')
      const list = response.data?.subjects || []

      setSubjects(list.map(normalizeSubject))
    } catch (error) {
      Alert.alert(
        'Unable to Load Subjects',
        getErrorMessage(error, 'Please try again.')
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSubjects()
  }, [fetchSubjects])

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return subjects

    return subjects.filter(
      subject =>
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        subject.teacher.toLowerCase().includes(query)
    )
  }, [subjects, search])

  const totalCount = subjects.length

  const totalChapterCount = subjects.reduce(
    (sum, item) => sum + Number(item.totalChapters || 0),
    0
  )

  const completedChapterCount = subjects.reduce(
    (sum, item) => sum + Number(item.completedChapters || 0),
    0
  )

  const remainingChapterCount = Math.max(
    0,
    totalChapterCount - completedChapterCount
  )

  const overallProgress =
    totalChapterCount > 0
      ? Math.round((completedChapterCount / totalChapterCount) * 100)
      : 0

  const resetForm = () => {
    setName('')
    setCode('')
    setTeacher('')
    setTotalChapters('')
    setCompletedChapters('')
    setSelectedColor(coral)
    setEditingId(null)
  }

  const openAddModal = () => {
    resetForm()
    setModalVisible(true)
  }

  const openEditModal = subject => {
    setEditingId(subject.id)
    setName(subject.name)
    setCode(subject.code)
    setTeacher(subject.teacher === 'Not Assigned' ? '' : subject.teacher)
    setTotalChapters(String(subject.totalChapters))
    setCompletedChapters(String(subject.completedChapters))
    setSelectedColor(subject.color || coral)
    setModalVisible(true)
  }

  const closeModal = () => {
    if (saving) return

    setModalVisible(false)
    resetForm()
  }

  const saveSubject = async () => {
    if (saving) return

    if (!name.trim()) {
      Alert.alert('Missing Information', 'Please enter subject name.')
      return
    }

    if (name.trim().length > 80) {
      Alert.alert('Invalid Name', 'Subject name cannot exceed 80 characters.')
      return
    }

    if (!code.trim()) {
      Alert.alert('Missing Information', 'Please enter subject code.')
      return
    }

    if (code.trim().length > 20) {
      Alert.alert('Invalid Code', 'Subject code cannot exceed 20 characters.')
      return
    }

    if (teacher.trim().length > 60) {
      Alert.alert(
        'Invalid Teacher',
        'Teacher name cannot exceed 60 characters.'
      )
      return
    }

    if (
      !totalChapters.trim() ||
      !Number.isInteger(Number(totalChapters)) ||
      Number(totalChapters) < 1
    ) {
      Alert.alert(
        'Invalid Chapters',
        'Total chapters must be a whole number of at least 1.'
      )
      return
    }

    const total = Number(totalChapters)
    const completed = completedChapters.trim() ? Number(completedChapters) : 0

    if (!Number.isInteger(completed) || completed < 0 || completed > total) {
      Alert.alert(
        'Invalid Progress',
        'Completed chapters must be between 0 and total chapters.'
      )
      return
    }

    const subjectData = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      teacher: teacher.trim(),
      totalChapters: total,
      completedChapters: completed,
      color: selectedColor
    }

    setSaving(true)

    try {
      if (editingId) {
        const response = await API.put(`/subjects/${editingId}`, subjectData)

        const updated = normalizeSubject(response.data.subject)

        setSubjects(previous =>
          previous.map(item => (item.id === editingId ? updated : item))
        )
      } else {
        const response = await API.post('/subjects', subjectData)
        const created = normalizeSubject(response.data.subject)

        setSubjects(previous => [created, ...previous])
      }

      setModalVisible(false)
      resetForm()
    } catch (error) {
      Alert.alert(
        editingId ? 'Update Failed' : 'Create Failed',
        getErrorMessage(error, 'Unable to save subject. Please try again.')
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSubject = (id, subjectName) => {
    Alert.alert(
      'Delete Subject',
      `Are you sure you want to delete ${subjectName}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (deletingId) return

            setDeletingId(id)

            try {
              await API.delete(`/subjects/${id}`)

              setSubjects(previous => previous.filter(item => item.id !== id))
            } catch (error) {
              Alert.alert(
                'Delete Failed',
                getErrorMessage(error, 'Unable to delete subject.')
              )
            } finally {
              setDeletingId(null)
            }
          }
        }
      ]
    )
  }

  const updateProgress = async (subject, change) => {
    const current = Number(subject.completedChapters || 0)
    const total = Number(subject.totalChapters || 0)
    const next = Math.max(0, Math.min(total, current + change))

    if (next === current) return

    try {
      const response = await API.put(`/subjects/${subject.id}`, {
        completedChapters: next
      })

      const updated = normalizeSubject(response.data.subject)

      setSubjects(previous =>
        previous.map(item => (item.id === subject.id ? updated : item))
      )
    } catch (error) {
      Alert.alert(
        'Progress Update Failed',
        getErrorMessage(error, 'Unable to update chapter progress.')
      )
    }
  }

  const renderSubject = subject => {
    const total = Number(subject.totalChapters || 0)
    const completed = Number(subject.completedChapters || 0)

    const progress = total > 0 ? Math.round((completed / total) * 100) : 0

    return (
      <View key={subject.id} style={styles.subjectCard}>
        <View style={styles.cardTop}>
          <View style={styles.subjectInfo}>
            <View
              style={[
                styles.subjectIcon,
                { backgroundColor: subject.color + '20' }
              ]}
            >
              <BookOpen size={23} color={subject.color} />
            </View>

            <View style={styles.subjectNameContainer}>
              <Text style={styles.subjectName}>{subject.name}</Text>

              <Text style={styles.subjectDescription} numberOfLines={2}>
                {subject.code} · {subject.teacher}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => openEditModal(subject)}
              disabled={!!deletingId}
            >
              <Pencil size={17} color={teal} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDeleteSubject(subject.id, subject.name)}
              disabled={!!deletingId}
            >
              {deletingId === subject.id ? (
                <ActivityIndicator size='small' color='#E05252' />
              ) : (
                <Trash2 size={17} color='#E05252' />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Subject Progress</Text>

          <Text style={[styles.progressPercent, { color: subject.color }]}>
            {progress}%
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress}%`,
                backgroundColor: subject.color
              }
            ]}
          />
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.chapterInfo}>
            <CheckCircle2 size={15} color={teal} />

            <Text style={styles.chapterText}>
              {completed}/{total} Chapters completed
            </Text>
          </View>

          <View style={styles.progressActions}>
            <TouchableOpacity
              style={styles.progressButton}
              onPress={() => updateProgress(subject, -1)}
              disabled={completed === 0}
            >
              <Text style={styles.minusText}>−</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.progressButton,
                {
                  backgroundColor: subject.color,
                  borderColor: subject.color
                }
              ]}
              onPress={() => updateProgress(subject, 1)}
              disabled={completed === total}
            >
              <Text style={styles.plusText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size='large' color={coral} />
          <Text style={styles.loadingText}>Loading subjects...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>My Subjects</Text>

            <Text style={styles.subheading}>
              Organize your learning journey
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

        <View style={styles.overviewCard}>
          <View style={styles.overviewTop}>
            <View>
              <Text style={styles.overviewLabel}>
                Overall Learning Progress
              </Text>

              <Text style={styles.overviewPercent}>{overallProgress}%</Text>

              <Text style={styles.overviewCaption}>
                Keep learning, keep growing!
              </Text>
            </View>

            <View style={styles.overviewIcon}>
              <Target size={30} color='#FFFFFF' />
            </View>
          </View>

          <View style={styles.overviewTrack}>
            <View
              style={[styles.overviewFill, { width: `${overallProgress}%` }]}
            />
          </View>

          <Text style={styles.overviewBottom}>
            {completedChapterCount} of {totalChapterCount} chapters completed
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconCoral}>
              <BookMarked size={20} color={coral} />
            </View>

            <Text style={styles.statNumber}>{totalCount}</Text>
            <Text style={styles.statLabel}>Subjects</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIconTeal}>
              <CheckCircle2 size={20} color={teal} />
            </View>

            <Text style={styles.statNumber}>{completedChapterCount}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIconBlue}>
              <Clock3 size={20} color='#7189D9' />
            </View>

            <Text style={styles.statNumber}>{remainingChapterCount}</Text>
            <Text style={styles.statLabel}>Remaining</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Your Subjects</Text>

            <Text style={styles.sectionSubtitle}>
              Track your progress subject by subject
            </Text>
          </View>

          <Text style={styles.countText}>{totalCount} Total</Text>
        </View>

        <View style={styles.searchBox}>
          <Search size={19} color={colors.muted} />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder='Search subjects...'
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={18} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        {filteredSubjects.length > 0 ? (
          filteredSubjects.map(renderSubject)
        ) : (
          <View style={styles.emptyState}>
            <BookOpen size={38} color={colors.muted} />

            <Text style={styles.emptyTitle}>No Subjects Found</Text>

            <Text style={styles.emptyText}>
              {search
                ? 'Try searching with another name.'
                : 'Start by adding your first subject.'}
            </Text>

            {!search && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={openAddModal}
              >
                <Plus size={17} color='#FFFFFF' />
                <Text style={styles.addButtonText}>Add Subject</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>💡 Study Tip</Text>

          <Text style={styles.tipText}>
            Break your subjects into small chapters and complete them regularly.
            Consistency is the key to success!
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
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingId ? 'Edit Subject' : 'Add New Subject'}
                </Text>

                <Text style={styles.modalSubtitle}>
                  Enter your subject details
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModal}
                disabled={saving}
              >
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps='handled'
            >
              <Text style={styles.inputLabel}>Subject Name *</Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder='e.g. Data Structures'
                placeholderTextColor={colors.muted}
                maxLength={80}
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Subject Code *</Text>

              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder='e.g. CS301'
                placeholderTextColor={colors.muted}
                autoCapitalize='characters'
                maxLength={20}
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Teacher Name</Text>

              <TextInput
                value={teacher}
                onChangeText={setTeacher}
                placeholder='Enter teacher name (optional)'
                placeholderTextColor={colors.muted}
                maxLength={60}
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Total Chapters *</Text>

              <TextInput
                value={totalChapters}
                onChangeText={setTotalChapters}
                placeholder='e.g. 20'
                placeholderTextColor={colors.muted}
                keyboardType='number-pad'
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Completed Chapters</Text>

              <TextInput
                value={completedChapters}
                onChangeText={setCompletedChapters}
                placeholder='e.g. 5'
                placeholderTextColor={colors.muted}
                keyboardType='number-pad'
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Choose Subject Color</Text>

              <View style={styles.colorRow}>
                {subjectColors.map(color => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color },
                      selectedColor === color && styles.selectedColor
                    ]}
                  >
                    {selectedColor === color && (
                      <CheckCircle2 size={19} color='#FFFFFF' />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.saveButton, saving && styles.disabledButton]}
                onPress={saveSubject}
                activeOpacity={0.85}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color='#FFFFFF' />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingId ? 'Update Subject' : 'Save Subject'}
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

const createStyles = colors =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background
    },
    container: {
      padding: 20,
      paddingBottom: 35
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center'
    },
    loadingText: {
      marginTop: 12,
      color: colors.muted,
      fontSize: 13
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 22
    },
    heading: {
      fontSize: 27,
      fontWeight: '900',
      color: colors.text
    },
    subheading: {
      fontSize: 13,
      marginTop: 5,
      color: colors.muted
    },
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
    overviewCard: {
      backgroundColor: coral,
      padding: 20,
      borderRadius: 20,
      marginBottom: 17
    },
    overviewTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    overviewLabel: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '600'
    },
    overviewPercent: {
      color: '#FFFFFF',
      fontSize: 35,
      fontWeight: '900',
      marginTop: 5
    },
    overviewCaption: {
      color: '#FFFFFF',
      fontSize: 12,
      opacity: 0.9
    },
    overviewIcon: {
      width: 55,
      height: 55,
      borderRadius: 17,
      backgroundColor: '#FFFFFF30',
      alignItems: 'center',
      justifyContent: 'center'
    },
    overviewTrack: {
      height: 8,
      backgroundColor: '#FFFFFF45',
      borderRadius: 10,
      overflow: 'hidden',
      marginTop: 19
    },
    overviewFill: {
      height: '100%',
      backgroundColor: '#FFFFFF',
      borderRadius: 10
    },
    overviewBottom: {
      color: '#FFFFFF',
      fontSize: 11,
      marginTop: 9,
      opacity: 0.95
    },
    statsRow: {
      flexDirection: 'row',
      gap: 9,
      marginBottom: 27
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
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
    statIconTeal: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: '#168F8320',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8
    },
    statIconBlue: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: '#7189D920',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8
    },
    statNumber: {
      fontSize: 21,
      fontWeight: '900',
      color: colors.text
    },
    statLabel: {
      fontSize: 10,
      marginTop: 3,
      fontWeight: '600',
      color: colors.muted
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '900',
      color: colors.text
    },
    sectionSubtitle: {
      fontSize: 12,
      marginTop: 4,
      color: colors.muted
    },
    countText: {
      fontSize: 12,
      fontWeight: '800',
      color: coral
    },
    searchBox: {
      height: 48,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      marginBottom: 15,
      gap: 10
    },
    searchInput: {
      flex: 1,
      fontSize: 13,
      color: colors.text
    },
    subjectCard: {
      borderRadius: 17,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      marginBottom: 13
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between'
    },
    subjectInfo: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11
    },
    subjectIcon: {
      width: 45,
      height: 45,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center'
    },
    subjectNameContainer: {
      flex: 1
    },
    subjectName: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text
    },
    subjectDescription: {
      fontSize: 11,
      marginTop: 4,
      lineHeight: 16,
      color: colors.muted
    },
    actions: {
      flexDirection: 'row',
      gap: 5,
      marginLeft: 5
    },
    actionButton: {
      width: 31,
      height: 31,
      alignItems: 'center',
      justifyContent: 'center'
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 19,
      marginBottom: 8
    },
    progressLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.muted
    },
    progressPercent: {
      fontSize: 12,
      fontWeight: '900'
    },
    progressTrack: {
      height: 7,
      borderRadius: 10,
      overflow: 'hidden',
      backgroundColor: colors.soft
    },
    progressFill: {
      height: '100%',
      borderRadius: 10
    },
    cardBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 13
    },
    chapterInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6
    },
    chapterText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.muted
    },
    progressActions: {
      flexDirection: 'row',
      gap: 7
    },
    progressButton: {
      width: 29,
      height: 29,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    minusText: {
      color: colors.muted,
      fontSize: 18,
      fontWeight: '700'
    },
    plusText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '700'
    },
    emptyState: {
      padding: 28,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: 'center',
      marginTop: 5
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '800',
      marginTop: 13,
      color: colors.text
    },
    emptyText: {
      fontSize: 12,
      textAlign: 'center',
      marginTop: 7,
      color: colors.muted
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
      marginTop: 12,
      backgroundColor: colors.soft
    },
    tipTitle: {
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 7,
      color: colors.text
    },
    tipText: {
      fontSize: 12,
      lineHeight: 19,
      color: colors.muted
    },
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
      maxHeight: '90%',
      backgroundColor: colors.card
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20
    },
    modalTitle: {
      fontSize: 21,
      fontWeight: '900',
      color: colors.text
    },
    modalSubtitle: {
      fontSize: 12,
      marginTop: 4,
      color: colors.muted
    },
    closeButton: {
      width: 37,
      height: 37,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.soft
    },
    inputLabel: {
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 8,
      marginTop: 12,
      color: colors.text
    },
    input: {
      minHeight: 47,
      borderWidth: 1,
      borderRadius: 11,
      paddingHorizontal: 13,
      fontSize: 13,
      backgroundColor: colors.soft,
      color: colors.text,
      borderColor: colors.border
    },
    colorRow: {
      flexDirection: 'row',
      gap: 13,
      marginTop: 5,
      marginBottom: 23
    },
    colorOption: {
      width: 35,
      height: 35,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center'
    },
    selectedColor: {
      borderWidth: 3,
      borderColor: '#FFFFFF'
    },
    saveButton: {
      height: 49,
      backgroundColor: coral,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8
    },
    disabledButton: {
      opacity: 0.65
    },
    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '900'
    }
  })
