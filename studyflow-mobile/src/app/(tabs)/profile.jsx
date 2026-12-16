import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import {
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  Pencil,
  LockKeyhole,
  Trash2,
  LogOut,
  Moon,
  Sun,
  ChevronRight,
  X,
  Camera,
  BookOpen,
  ShieldCheck,
  CalendarDays,
  Eye,
  EyeOff,
  Building2,
  Save,
  XCircle,
  ArrowLeft,
  ImagePlus
} from 'lucide-react-native'

import { useAppTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import API from '../../services/api'

const coral = '#E97860'
const teal = '#168F83'

const defaultProfile = {
  firstName: 'Student',
  lastName: 'Name',
  email: 'student@example.com',
  mobileNumber: '',
  profilePhoto: '',
  educationType: 'Self Study',
  institution: '',
  course: 'MCA',
  className: '',
  semester: '',
  academicYear: '2026-2027',
  dailyTarget: '8'
}

export default function ProfileScreen () {
  const router = useRouter()
  const { isDark, colors, toggleTheme } = useAppTheme()
  const { logout: clearAuthSession } = useAuth()

  const [profile, setProfile] = useState(defaultProfile)
  const [formData, setFormData] = useState(defaultProfile)

  const [editVisible, setEditVisible] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  const fullName =
    `${profile.firstName} ${profile.lastName}`.trim() || 'Student'

  const initials =
    `${profile.firstName?.[0] || ''}${
      profile.lastName?.[0] || ''
    }`.toUpperCase() || 'S'

  // GET PROFILE FROM BACKEND
  const fetchProfile = async () => {
    try {
      const response = await API.get('/auth/me')
      const user = response.data?.user

      if (!user) {
        throw new Error('Profile information not found.')
      }

      setProfile(prev => ({
        ...prev,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        mobileNumber: user.mobileNumber || '',
        profilePhoto: user.profilePhoto || '',
        educationType: user.educationType || 'Self Study',
        institution: user.institution || '',
        course: user.course || '',
        className: user.className || '',
        semester: user.semester || '',
        academicYear: user.academicYear || ''
      }))
    } catch (error) {
      Alert.alert(
        'Profile Error',
        error.response?.data?.message ||
          'Unable to load your profile. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [])

  const goBack = () => {
    if (router.canGoBack()) {
      router.back()
    } else {
      router.replace('/(tabs)')
    }
  }

  const openEdit = () => {
    setFormData({ ...profile })
    setEditVisible(true)
  }

  const cancelEdit = () => {
    setFormData({ ...profile })
    setEditVisible(false)
  }

  const updateField = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  // UPDATE PROFILE THROUGH BACKEND
  const saveProfile = async () => {
    if (!formData.firstName.trim()) {
      Alert.alert('Missing Information', 'First name is required.')
      return
    }

    if (!formData.email.trim()) {
      Alert.alert('Missing Information', 'Email address is required.')
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(formData.email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.')
      return
    }

    if (
      !formData.dailyTarget.trim() ||
      !Number.isInteger(Number(formData.dailyTarget)) ||
      Number(formData.dailyTarget) < 1 ||
      Number(formData.dailyTarget) > 24
    ) {
      Alert.alert(
        'Invalid Target',
        'Daily study target must be between 1 and 24 hours.'
      )
      return
    }

    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      mobileNumber: formData.mobileNumber.trim(),
      educationType: formData.educationType,
      institution: formData.institution.trim(),
      course: formData.course.trim(),
      className: formData.className.trim(),
      semester: formData.semester.trim(),
      academicYear: formData.academicYear.trim()
    }

    try {
      setSaving(true)

      const response = await API.put('/auth/update-profile', payload)
      const user = response.data?.user

      if (!user) {
        throw new Error('Updated profile was not returned by the server.')
      }

      setProfile(prev => ({
        ...prev,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || prev.email,
        mobileNumber: user.mobileNumber || '',
        profilePhoto: user.profilePhoto || prev.profilePhoto,
        educationType: user.educationType || 'Self Study',
        institution: user.institution || '',
        course: user.course || '',
        className: user.className || '',
        semester: user.semester || '',
        academicYear: user.academicYear || '',
        dailyTarget: formData.dailyTarget
      }))

      setEditVisible(false)

      Alert.alert(
        'Profile Updated',
        response.data?.message || 'Your profile has been updated successfully.'
      )
    } catch (error) {
      Alert.alert(
        'Update Failed',
        error.response?.data?.message ||
          error.message ||
          'Unable to update your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  // SELECT IMAGE FROM PHONE GALLERY
  const selectProfilePhoto = async () => {
    if (uploadingPhoto) return

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow StudyFlow to access your photos to set a profile picture.'
        )
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85
      })

      if (result.canceled || !result.assets?.length) return

      const asset = result.assets[0]

      if (!asset.uri) {
        Alert.alert('Image Error', 'Unable to read the selected image.')
        return
      }

      await uploadProfilePhoto(asset)
    } catch (error) {
      Alert.alert('Image Error', error.message || 'Unable to select the image.')
    }
  }

  // UPLOAD IMAGE TO CLOUDINARY THROUGH BACKEND
  const uploadProfilePhoto = async asset => {
    try {
      setUploadingPhoto(true)

      const fileName = asset.fileName || `studyflow-profile-${Date.now()}.jpg`

      const mimeType = asset.mimeType || 'image/jpeg'

      const formData = new FormData()

      formData.append('profilePhoto', {
        uri: asset.uri,
        name: fileName,
        type: mimeType
      })

      const response = await API.put('/auth/upload-profile-photo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      const photoUrl = response.data?.profilePhoto

      if (!photoUrl) {
        throw new Error('The server did not return the uploaded photo.')
      }

      setProfile(prev => ({
        ...prev,
        profilePhoto: photoUrl
      }))

      Alert.alert(
        'Photo Updated',
        'Your profile photo has been uploaded successfully.'
      )
    } catch (error) {
      Alert.alert(
        'Upload Failed',
        error.response?.data?.message ||
          error.message ||
          'Unable to upload your profile photo.'
      )
    } finally {
      setUploadingPhoto(false)
    }
  }

  // REMOVE PROFILE PHOTO
  const removeProfilePhoto = async () => {
    if (uploadingPhoto) return

    Alert.alert(
      'Remove Profile Photo',
      'Are you sure you want to remove your profile photo?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              setUploadingPhoto(true)

              const response = await API.delete('/auth/remove-profile-photo')

              setProfile(prev => ({
                ...prev,
                profilePhoto: response.data?.profilePhoto || ''
              }))

              Alert.alert(
                'Photo Removed',
                'Your profile photo has been removed successfully.'
              )
            } catch (error) {
              Alert.alert(
                'Remove Failed',
                error.response?.data?.message ||
                  'Unable to remove your profile photo.'
              )
            } finally {
              setUploadingPhoto(false)
            }
          }
        }
      ]
    )
  }

  const showPhotoOptions = () => {
    if (uploadingPhoto) return

    const options = [
      {
        text: 'Choose from Gallery',
        onPress: selectProfilePhoto
      }
    ]

    if (profile.profilePhoto) {
      options.push({
        text: 'Remove Profile Photo',
        style: 'destructive',
        onPress: removeProfilePhoto
      })
    }

    options.push({
      text: 'Cancel',
      style: 'cancel'
    })

    Alert.alert('Profile Photo', 'Choose an option', options)
  }

  // CHANGE PASSWORD THROUGH BACKEND
  const updatePasswordField = (field, value) => {
    setPasswordData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const togglePassword = field => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }))
  }

  const changePassword = async () => {
    const { currentPassword, newPassword, confirmPassword } = passwordData

    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Missing Information', 'Please fill all password fields.')
      return
    }

    if (newPassword.length < 8) {
      Alert.alert(
        'Weak Password',
        'New password must contain at least 8 characters.'
      )
      return
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        'Password Mismatch',
        'New password and confirm password do not match.'
      )
      return
    }

    if (currentPassword === newPassword) {
      Alert.alert(
        'Invalid Password',
        'New password must be different from your current password.'
      )
      return
    }

    try {
      setChangingPassword(true)

      const response = await API.put('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmNewPassword: confirmPassword
      })

      setPasswordVisible(false)

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })

      setShowPasswords({
        current: false,
        new: false,
        confirm: false
      })

      Alert.alert(
        'Password Changed',
        response.data?.message ||
          'Your password has been changed. Please log in again with your new password.',
        [
          {
            text: 'Continue',
            onPress: async () => {
              try {
                await clearAuthSession()
              } finally {
                router.replace('/login')
              }
            }
          }
        ]
      )
    } catch (error) {
      Alert.alert(
        'Password Change Failed',
        error.response?.data?.message ||
          'Unable to change your password. Please try again.'
      )
    } finally {
      setChangingPassword(false)
    }
  }

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Account deletion is not available yet. This feature will be connected when the backend supports account deletion.'
    )
  }

  const logout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {
        text: 'Cancel',
        style: 'cancel'
      },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          if (loggingOut) return

          try {
            setLoggingOut(true)
            await clearAuthSession()
          } catch (error) {
            setLoggingOut(false)

            Alert.alert(
              'Logout Failed',
              'Unable to logout right now. Please try again.'
            )
          }
        }
      }
    ])
  }

  const showSecurityMessage = () => {
    Alert.alert(
      'Account Security',
      'Your account is protected by StudyFlow authentication.'
    )
  }

  const cardStyle = {
    backgroundColor: colors.card,
    borderColor: colors.border
  }

  const inputStyle = {
    backgroundColor: colors.background,
    borderColor: colors.border,
    color: colors.text
  }

  const renderInput = (label, field, placeholder, keyboardType = 'default') => (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: colors.text }]}>{label}</Text>

      <TextInput
        value={formData[field] || ''}
        onChangeText={value => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        editable={field !== 'email'}
        style={[
          styles.input,
          inputStyle,
          field === 'email' && { opacity: 0.65 }
        ]}
      />

      {field === 'email' && (
        <Text style={[styles.helperText, { color: colors.muted }]}>
          Email address cannot be changed.
        </Text>
      )}
    </View>
  )

  const DetailRow = ({ icon: Icon, label, value, iconColor = coral }) => (
    <View style={styles.detailRow}>
      <View style={[styles.detailIcon, { backgroundColor: iconColor + '20' }]}>
        <Icon size={18} color={iconColor} />
      </View>

      <View style={styles.detailContent}>
        <Text style={[styles.detailLabel, { color: colors.muted }]}>
          {label}
        </Text>

        <Text style={[styles.detailValue, { color: colors.text }]}>
          {value || 'Not added'}
        </Text>
      </View>
    </View>
  )

  const SettingRow = ({ icon: Icon, title, subtitle, color, onPress }) => (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.settingIcon, { backgroundColor: color + '20' }]}>
        <Icon size={19} color={color} />
      </View>

      <View style={styles.settingInfo}>
        <Text style={[styles.settingTitle, { color: colors.text }]}>
          {title}
        </Text>

        {!!subtitle && (
          <Text style={[styles.settingSubtitle, { color: colors.muted }]}>
            {subtitle}
          </Text>
        )}
      </View>

      <ChevronRight size={19} color={colors.muted} />
    </TouchableOpacity>
  )

  const SectionTitle = ({ title, subtitle }) => (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>

      {!!subtitle && (
        <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
          {subtitle}
        </Text>
      )}
    </View>
  )

  const PasswordInput = ({ label, field, visibilityField, placeholder }) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: colors.text }]}>{label}</Text>

      <View style={styles.passwordInputContainer}>
        <TextInput
          value={passwordData[field]}
          onChangeText={value => updatePasswordField(field, value)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          secureTextEntry={!showPasswords[visibilityField]}
          autoCapitalize='none'
          style={[styles.input, styles.passwordInput, inputStyle]}
        />

        <TouchableOpacity
          style={styles.passwordEye}
          onPress={() => togglePassword(visibilityField)}
        >
          {showPasswords[visibilityField] ? (
            <EyeOff size={19} color={colors.muted} />
          ) : (
            <Eye size={19} color={colors.muted} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  )

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          styles.loadingContainer,
          { backgroundColor: colors.background }
        ]}
      >
        <ActivityIndicator size='large' color={coral} />
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Loading your profile...
        </Text>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.heading, { color: colors.text }]}>
              My Profile
            </Text>

            <Text style={[styles.subheading, { color: colors.muted }]}>
              Manage your personal information
            </Text>
          </View>

          <TouchableOpacity
            style={styles.headerBack}
            onPress={goBack}
            activeOpacity={0.8}
          >
            <ArrowLeft size={20} color='#FFFFFF' />
          </TouchableOpacity>
        </View>

        {/* PROFILE CARD */}
        <View style={[styles.profileCard, cardStyle]}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              {profile.profilePhoto ? (
                <Image
                  source={{ uri: profile.profilePhoto }}
                  style={styles.avatarImage}
                  resizeMode='cover'
                />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>

            <TouchableOpacity
              style={[styles.cameraButton, uploadingPhoto && { opacity: 0.65 }]}
              onPress={showPhotoOptions}
              disabled={uploadingPhoto}
              activeOpacity={0.8}
            >
              {uploadingPhoto ? (
                <ActivityIndicator size='small' color='#FFFFFF' />
              ) : (
                <Camera size={15} color='#FFFFFF' />
              )}
            </TouchableOpacity>
          </View>

          {uploadingPhoto && (
            <Text style={[styles.photoUploadingText, { color: teal }]}>
              Updating profile photo...
            </Text>
          )}

          <Text style={[styles.profileName, { color: colors.text }]}>
            {fullName}
          </Text>

          <Text style={[styles.profileEmail, { color: colors.muted }]}>
            {profile.email}
          </Text>

          <View style={styles.educationBadge}>
            <GraduationCap size={15} color={teal} />

            <Text style={styles.educationBadgeText}>
              {profile.educationType || 'Student'}
            </Text>
          </View>

          <View style={styles.activeBadge}>
            <ShieldCheck size={15} color={teal} />
            <Text style={styles.activeBadgeText}>Active Account</Text>
          </View>

          <TouchableOpacity style={styles.editProfileButton} onPress={openEdit}>
            <Pencil size={15} color='#FFFFFF' />
            <Text style={styles.editProfileText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* PERSONAL INFORMATION */}
        <SectionTitle
          title='Personal Information'
          subtitle='Your basic account and contact information'
        />

        <View style={[styles.infoCard, cardStyle]}>
          <DetailRow
            icon={UserRound}
            label='First Name'
            value={profile.firstName}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={UserRound}
            label='Last Name'
            value={profile.lastName}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow icon={Mail} label='Email Address' value={profile.email} />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={Phone}
            label='Mobile Number'
            value={profile.mobileNumber}
            iconColor={teal}
          />
        </View>

        {/* ACADEMIC INFORMATION */}
        <SectionTitle
          title='Academic Information'
          subtitle='Your education and institution details'
        />

        <View style={[styles.infoCard, cardStyle]}>
          <DetailRow
            icon={GraduationCap}
            label='Education Type'
            value={profile.educationType}
            iconColor={teal}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={Building2}
            label='Institution'
            value={profile.institution}
            iconColor={teal}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={BookOpen}
            label='Course'
            value={profile.course}
            iconColor={teal}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={BookOpen}
            label='Class'
            value={profile.className}
            iconColor={teal}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={GraduationCap}
            label='Semester'
            value={profile.semester}
            iconColor={teal}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <DetailRow
            icon={CalendarDays}
            label='Academic Year'
            value={profile.academicYear}
            iconColor={teal}
          />
        </View>

        {/* DAILY STUDY TARGET */}
        <SectionTitle
          title='Daily Study Target'
          subtitle='Your daily learning time'
        />

        <View style={[styles.targetCard, cardStyle]}>
          <View style={styles.targetMain}>
            <View style={styles.targetIcon}>
              <BookOpen size={23} color={teal} />
            </View>

            <View style={styles.targetInfo}>
              <Text style={[styles.targetValue, { color: colors.text }]}>
                {profile.dailyTarget} Hours
              </Text>

              <Text style={[styles.targetLabel, { color: colors.muted }]}>
                Daily Study Target
              </Text>
            </View>

            <TouchableOpacity
              style={styles.targetEditButton}
              onPress={openEdit}
            >
              <Pencil size={16} color={coral} />
            </TouchableOpacity>
          </View>
        </View>

        {/* PREFERENCES */}
        <SectionTitle title='Preferences' />

        <View style={[styles.settingsCard, cardStyle]}>
          <View style={styles.settingRow}>
            <View
              style={[styles.settingIcon, { backgroundColor: '#7189D920' }]}
            >
              {isDark ? (
                <Moon size={19} color='#8B9FEA' />
              ) : (
                <Sun size={19} color='#D69A45' />
              )}
            </View>

            <View style={styles.settingInfo}>
              <Text style={[styles.settingTitle, { color: colors.text }]}>
                Dark Mode
              </Text>

              <Text style={[styles.settingSubtitle, { color: colors.muted }]}>
                Change app appearance
              </Text>
            </View>

            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: '#D6CDC8', true: teal }}
              thumbColor='#FFFFFF'
            />
          </View>
        </View>

        {/* SECURITY */}
        <SectionTitle title='Account & Security' />

        <View style={[styles.settingsCard, cardStyle]}>
          <SettingRow
            icon={LockKeyhole}
            title='Change Password'
            subtitle='Update your account password'
            color={teal}
            onPress={() => setPasswordVisible(true)}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <SettingRow
            icon={ShieldCheck}
            title='Account Security'
            subtitle='Your account protection'
            color='#7189D9'
            onPress={showSecurityMessage}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <SettingRow
            icon={Trash2}
            title='Delete Account'
            subtitle='Permanently delete your account'
            color='#E05252'
            onPress={confirmDeleteAccount}
          />
        </View>

        {/* LOGOUT */}
        <TouchableOpacity
          style={[styles.logoutButton, loggingOut && { opacity: 0.65 }]}
          onPress={logout}
          disabled={loggingOut}
          activeOpacity={0.85}
        >
          <LogOut size={18} color='#FFFFFF' />

          <Text style={styles.logoutText}>
            {loggingOut ? 'Logging out...' : 'Logout'}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: colors.muted }]}>
          StudyFlow Mobile • Version 1.0.0
        </Text>
      </ScrollView>

      {/* EDIT PROFILE MODAL */}
      <Modal
        visible={editVisible}
        transparent
        animationType='slide'
        onRequestClose={cancelEdit}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Edit Profile
                </Text>

                <Text style={[styles.modalSubtitle, { color: colors.muted }]}>
                  Update your personal and academic details
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: colors.soft }]}
                onPress={cancelEdit}
              >
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps='handled'
            >
              <Text style={[styles.formSectionTitle, { color: coral }]}>
                PERSONAL INFORMATION
              </Text>

              {renderInput('First Name *', 'firstName', 'Enter first name')}
              {renderInput('Last Name', 'lastName', 'Enter last name')}

              {renderInput(
                'Email Address',
                'email',
                'Enter email address',
                'email-address'
              )}

              {renderInput(
                'Mobile Number',
                'mobileNumber',
                'Enter mobile number',
                'phone-pad'
              )}

              <Text style={[styles.formSectionTitle, { color: teal }]}>
                ACADEMIC INFORMATION
              </Text>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>
                  Education Type
                </Text>

                <View style={styles.choiceContainer}>
                  {[
                    'School',
                    'College',
                    'University',
                    'Coaching',
                    'Competitive Exam',
                    'Self Study'
                  ].map(item => (
                    <TouchableOpacity
                      key={item}
                      onPress={() => updateField('educationType', item)}
                      style={[
                        styles.choiceButton,
                        {
                          backgroundColor:
                            formData.educationType === item
                              ? coral
                              : colors.background,
                          borderColor:
                            formData.educationType === item
                              ? coral
                              : colors.border
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          {
                            color:
                              formData.educationType === item
                                ? '#FFFFFF'
                                : colors.text
                          }
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {renderInput(
                'Institution',
                'institution',
                'Enter institution name'
              )}

              {renderInput('Course', 'course', 'e.g. MCA, B.Tech')}
              {renderInput('Class', 'className', 'Enter class')}
              {renderInput('Semester', 'semester', 'e.g. Semester 1')}
              {renderInput('Academic Year', 'academicYear', 'e.g. 2026-2027')}

              <Text style={[styles.formSectionTitle, { color: coral }]}>
                DAILY STUDY TARGET
              </Text>

              {renderInput(
                'Daily Study Target (Hours)',
                'dailyTarget',
                'e.g. 8',
                'number-pad'
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.cancelButton,
                    { borderColor: colors.border }
                  ]}
                  onPress={cancelEdit}
                  disabled={saving}
                  activeOpacity={0.8}
                >
                  <XCircle size={17} color={colors.text} />
                  <Text
                    style={[styles.cancelButtonText, { color: colors.text }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.saveButton,
                    saving && { opacity: 0.7 }
                  ]}
                  onPress={saveProfile}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  {saving ? (
                    <ActivityIndicator size='small' color='#FFFFFF' />
                  ) : (
                    <Save size={17} color='#FFFFFF' />
                  )}

                  <Text style={styles.saveButtonText}>
                    {saving ? 'Saving...' : 'Save Profile'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* CHANGE PASSWORD MODAL */}
      <Modal
        visible={passwordVisible}
        transparent
        animationType='slide'
        onRequestClose={() => setPasswordVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Change Password
                </Text>

                <Text style={[styles.modalSubtitle, { color: colors.muted }]}>
                  Keep your account secure
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: colors.soft }]}
                onPress={() => setPasswordVisible(false)}
              >
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <PasswordInput
              label='Current Password'
              field='currentPassword'
              visibilityField='current'
              placeholder='Enter current password'
            />

            <PasswordInput
              label='New Password'
              field='newPassword'
              visibilityField='new'
              placeholder='Enter new password'
            />

            <PasswordInput
              label='Confirm New Password'
              field='confirmPassword'
              visibilityField='confirm'
              placeholder='Confirm new password'
            />

            <View style={styles.passwordHint}>
              <ShieldCheck size={16} color={teal} />

              <Text style={[styles.helperText, { color: colors.muted }]}>
                New password must contain at least 8 characters.
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.passwordSaveButton,
                styles.saveButton,
                changingPassword && { opacity: 0.7 }
              ]}
              onPress={changePassword}
              disabled={changingPassword}
            >
              {changingPassword ? (
                <ActivityIndicator size='small' color='#FFFFFF' />
              ) : (
                <LockKeyhole size={17} color='#FFFFFF' />
              )}

              <Text style={styles.saveButtonText}>
                {changingPassword ? 'Updating...' : 'Update Password'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  loadingText: {
    fontSize: 13,
    marginTop: 12
  },
  container: {
    padding: 20,
    paddingBottom: 35
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 21
  },
  heading: {
    fontSize: 27,
    fontWeight: '900'
  },
  subheading: {
    fontSize: 12,
    marginTop: 5
  },
  headerBack: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: coral,
    alignItems: 'center',
    justifyContent: 'center'
  },
  profileCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 23,
    alignItems: 'center',
    marginBottom: 25
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 15
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: coral,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#FCE9E3',
    overflow: 'hidden'
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 50
  },
  avatarText: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF'
  },
  cameraButton: {
    position: 'absolute',
    right: -3,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: teal,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF'
  },
  photoUploadingText: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8
  },
  profileName: {
    fontSize: 22,
    fontWeight: '900'
  },
  profileEmail: {
    fontSize: 12,
    marginTop: 6
  },
  educationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#168F8318',
    marginTop: 14
  },
  educationBadgeText: {
    color: teal,
    fontSize: 11,
    fontWeight: '800'
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12
  },
  activeBadgeText: {
    color: teal,
    fontSize: 11,
    fontWeight: '800'
  },
  editProfileButton: {
    backgroundColor: coral,
    borderRadius: 11,
    paddingHorizontal: 21,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18
  },
  editProfileText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800'
  },
  sectionHeader: {
    marginBottom: 12,
    marginTop: 4
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900'
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 5
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 15,
    marginBottom: 23
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  detailContent: {
    flex: 1
  },
  detailLabel: {
    fontSize: 11,
    marginBottom: 5
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700'
  },
  divider: {
    height: 1
  },
  targetCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 23
  },
  targetMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13
  },
  targetIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#168F8318',
    alignItems: 'center',
    justifyContent: 'center'
  },
  targetInfo: {
    flex: 1
  },
  targetValue: {
    fontSize: 17,
    fontWeight: '900'
  },
  targetLabel: {
    fontSize: 11,
    marginTop: 5
  },
  targetEditButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#E9786018',
    alignItems: 'center',
    justifyContent: 'center'
  },
  settingsCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 23
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 11
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  settingInfo: {
    flex: 1
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '800'
  },
  settingSubtitle: {
    fontSize: 10,
    marginTop: 4
  },
  logoutButton: {
    height: 50,
    borderRadius: 13,
    backgroundColor: '#E05252',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 3
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900'
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 18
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
    maxHeight: '92%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 17
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '900'
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 4
  },
  closeButton: {
    width: 37,
    height: 37,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  formSectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginTop: 17,
    marginBottom: 3
  },
  inputGroup: {
    marginBottom: 7
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 12
  },
  input: {
    minHeight: 47,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 13
  },
  helperText: {
    fontSize: 10,
    marginTop: 5
  },
  choiceContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  choiceButton: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9
  },
  choiceText: {
    fontSize: 11,
    fontWeight: '700'
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    marginBottom: 8
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7
  },
  cancelButton: {
    borderWidth: 1
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: '800'
  },
  saveButton: {
    backgroundColor: coral
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900'
  },
  passwordSaveButton: {
    height: 48,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22
  },
  passwordInputContainer: {
    position: 'relative',
    justifyContent: 'center'
  },
  passwordInput: {
    paddingRight: 48
  },
  passwordEye: {
    position: 'absolute',
    right: 14,
    padding: 5
  },
  passwordHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 13
  }
})
