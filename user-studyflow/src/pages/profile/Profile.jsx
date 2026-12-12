import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Cropper from 'react-easy-crop'

import {
  ArrowLeft,
  UserRound,
  Camera,
  Save,
  LockKeyhole,
  GraduationCap,
  Mail,
  Phone,
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  X,
  ZoomIn,
  CheckCircle2,
  ShieldCheck,
  CalendarDays,
  Pencil,
  XCircle,
  Trash2,
  WifiOff
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import API from '../../services/api'
import { getProfileOffline, saveProfileOffline } from '../../services/offlineDB'

// ---------------- IMAGE CROP HELPERS ----------------

const createImage = url =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })

const getCroppedImg = async (imageSrc, pixelCrop) => {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (!blob) {
          reject(new Error('Image cropping failed'))
          return
        }

        resolve(blob)
      },
      'image/jpeg',
      0.92
    )
  })
}

// ---------------- ACCOUNT HELPER ----------------

const getStoredAccountId = user => {
  if (user?._id || user?.id || user?.userId) {
    return String(user._id || user.id || user.userId)
  }

  try {
    const storedUser = JSON.parse(localStorage.getItem('userData') || '{}')
    const account =
      storedUser?.user ||
      storedUser?.data?.user ||
      storedUser?.data ||
      storedUser

    const id = account?._id || account?.id || account?.userId

    if (id) return String(id)
  } catch (error) {
    console.error('Unable to read account information:', error)
  }

  return localStorage.getItem('userEmail') || 'guest'
}

// ---------------- MAIN COMPONENT ----------------

const Profile = () => {
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const { activeTheme } = useTheme()

  const accountId = getStoredAccountId(user)

  const [removingPhoto, setRemovingPhoto] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  // Offline mode
  const [isOfflineMode, setIsOfflineMode] = useState(() => !navigator.onLine)

  const isDark = activeTheme === 'dark'

  // Edit mode
  const [isEditing, setIsEditing] = useState(false)
  const [originalData, setOriginalData] = useState(null)

  // Message modal
  const [modal, setModal] = useState({
    open: false,
    type: 'success',
    title: '',
    message: ''
  })

  const showModal = (type, title, message) => {
    setModal({
      open: true,
      type,
      title,
      message
    })
  }

  const closeModal = () => {
    setModal(prev => ({
      ...prev,
      open: false
    }))
  }

  // Profile details
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobileNumber: '',
    educationType: 'Self Study',
    institution: '',
    course: '',
    className: '',
    semester: '',
    academicYear: ''
  })

  // Password
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  })

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })

  // Photo upload
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '')

  const [imageSrc, setImageSrc] = useState(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)

  // ---------------- THEME ----------------

  const colors = {
    page: isDark ? '#111827' : '#F7F8FC',
    card: isDark ? '#1F2937' : '#FFFFFF',
    cardSecondary: isDark ? '#273449' : '#F8F9FF',
    text: isDark ? '#F3F4F6' : '#24243D',
    muted: isDark ? '#A5B1C2' : '#85859B',
    border: isDark ? '#374151' : '#ECECF4',
    input: isDark ? '#111827' : '#FFFFFF',
    disabled: isDark ? '#273449' : '#F4F5FA',
    primary: '#6C63FF',
    secondary: '#18B6A4',
    accent: '#FFB547',
    successBg: isDark ? '#123B32' : '#E9F9F1',
    successText: isDark ? '#72DDB4' : '#16834C',
    dangerBg: isDark ? '#48252B' : '#FFF0F0',
    dangerText: isDark ? '#FF9A9A' : '#D34242'
  }

  const cardStyle = {
    background: colors.card,
    border: `1px solid ${colors.border}`,
    borderRadius: '20px',
    padding: 'clamp(18px, 3vw, 28px)',
    marginBottom: '22px',
    boxShadow: isDark
      ? '0 8px 28px rgba(0,0,0,0.12)'
      : '0 8px 30px rgba(40,40,80,0.035)'
  }

  const inputStyle = {
    width: '100%',
    padding: '13px 15px',
    border: `1px solid ${colors.border}`,
    borderRadius: '12px',
    outline: 'none',
    background: colors.input,
    color: colors.text,
    fontSize: '14px',
    boxSizing: 'border-box'
  }

  const labelStyle = {
    display: 'block',
    marginBottom: '8px',
    fontSize: '13px',
    fontWeight: 650,
    color: colors.muted
  }

  // ---------------- USER STORAGE ----------------

  const updateUserStorage = updatedUser => {
    setUser(updatedUser)

    localStorage.setItem('userData', JSON.stringify(updatedUser))

    localStorage.setItem(
      'userName',
      `${updatedUser.firstName || ''} ${updatedUser.lastName || ''}`.trim()
    )

    if (updatedUser.email) {
      localStorage.setItem('userEmail', updatedUser.email)
    }
  }

  // ---------------- PROFILE CACHE ----------------

  const updateProfileCache = async profile => {
    try {
      if (!accountId || accountId === 'guest') return

      await saveProfileOffline(accountId, profile)
    } catch (error) {
      console.error('Unable to save profile offline:', error)
    }
  }

  const applyProfileData = userData => {
    const details = {
      firstName: userData.firstName || '',
      lastName: userData.lastName || '',
      email: userData.email || '',
      mobileNumber: userData.mobileNumber || '',
      educationType: userData.educationType || 'Self Study',
      institution: userData.institution || '',
      course: userData.course || '',
      className: userData.className || '',
      semester: userData.semester || '',
      academicYear: userData.academicYear || ''
    }

    setFormData(details)
    setOriginalData(details)
    setProfilePhoto(userData.profilePhoto || '')
  }

  // ---------------- FETCH PROFILE ----------------

  const fetchProfile = async () => {
    try {
      const response = await API.get('/auth/me')
      const userData = response.data.user

      if (!userData) {
        throw new Error('Profile information was not returned by the server.')
      }

      applyProfileData(userData)
      updateUserStorage(userData)

      await updateProfileCache(userData)

      setIsOfflineMode(false)
      setIsEditing(false)
    } catch (error) {
      console.error('Profile fetch failed:', error)

      const isNetworkError = !navigator.onLine || !error.response

      if (isNetworkError) {
        setIsOfflineMode(true)

        try {
          const cachedProfile = await getProfileOffline(accountId)

          if (cachedProfile) {
            applyProfileData(cachedProfile)
          } else {
            setFormData({
              firstName: '',
              lastName: '',
              email: user?.email || '',
              mobileNumber: '',
              educationType: 'Self Study',
              institution: '',
              course: '',
              className: '',
              semester: '',
              academicYear: ''
            })

            setProfilePhoto(user?.profilePhoto || '')
          }
        } catch (cacheError) {
          console.error('Unable to load cached profile:', cacheError)
        }

        setIsEditing(false)
        return
      }

      showModal(
        'error',
        'Profile Loading Failed',
        error.response?.data?.message ||
          error.message ||
          'Unable to load your profile.'
      )
    } finally {
      setLoading(false)
    }
  }

  // ---------------- INITIAL LOAD + CONNECTION ----------------

  useEffect(() => {
    fetchProfile()

    const handleOffline = () => {
      setIsOfflineMode(true)
      setIsEditing(false)
      setImageSrc(null)
    }

    const handleOnline = () => {
      fetchProfile()
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  // ---------------- EDIT PROFILE ----------------

  const handleChange = e => {
    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleEdit = () => {
    if (isOfflineMode || !navigator.onLine) return

    setOriginalData({ ...formData })
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    if (originalData) {
      setFormData(originalData)
    }

    setIsEditing(false)
  }

  const handleProfileSubmit = async e => {
    e.preventDefault()

    if (isOfflineMode || !navigator.onLine) return

    setSaving(true)

    try {
      const response = await API.put('/auth/update-profile', {
        firstName: formData.firstName,
        lastName: formData.lastName,
        mobileNumber: formData.mobileNumber,
        educationType: formData.educationType,
        institution: formData.institution,
        course: formData.course,
        className: formData.className,
        semester: formData.semester,
        academicYear: formData.academicYear
      })

      const updatedUser = {
        ...user,
        ...response.data.user,
        email: formData.email,
        profilePhoto
      }

      updateUserStorage(updatedUser)
      await updateProfileCache(updatedUser)

      setFormData(prev => ({
        ...prev,
        ...response.data.user,
        email: formData.email
      }))

      setOriginalData({
        ...formData,
        ...response.data.user,
        email: formData.email
      })

      setIsEditing(false)

      showModal(
        'success',
        'Profile Updated',
        'Your profile details have been updated successfully.'
      )
    } catch (error) {
      showModal(
        'error',
        'Update Failed',
        error.response?.data?.message || 'Unable to update your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ---------------- PROFILE PHOTO ----------------

  const handleImageSelect = e => {
    if (isOfflineMode || !navigator.onLine) {
      e.target.value = ''
      return
    }

    const file = e.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      showModal('error', 'Invalid Image', 'Please select a valid image.')
      e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      showModal(
        'error',
        'Image Too Large',
        'Please select an image smaller than 5 MB.'
      )
      e.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      setImageSrc(reader.result)
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      setCroppedAreaPixels(null)
    }

    reader.onerror = () => {
      showModal('error', 'Image Error', 'Unable to read this image.')
    }

    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const onCropComplete = (_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels)
  }

  const handleCropSave = async () => {
    if (isOfflineMode || !navigator.onLine) return

    if (!imageSrc || !croppedAreaPixels) {
      showModal(
        'error',
        'Crop Image',
        'Please adjust your image before uploading.'
      )
      return
    }

    setUploading(true)

    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels)

      const croppedFile = new File([croppedBlob], 'profile-photo.jpg', {
        type: 'image/jpeg'
      })

      const uploadData = new FormData()
      uploadData.append('profilePhoto', croppedFile)

      const response = await API.put('/auth/upload-profile-photo', uploadData)

      const newPhoto =
        response.data.profilePhoto ||
        response.data.user?.profilePhoto ||
        response.data.data?.profilePhoto

      if (!newPhoto) {
        throw new Error('Server did not return the uploaded profile photo URL.')
      }

      setProfilePhoto(newPhoto)

      const updatedUser = {
        ...user,
        profilePhoto: newPhoto
      }

      updateUserStorage(updatedUser)
      await updateProfileCache(updatedUser)

      setImageSrc(null)
      setCroppedAreaPixels(null)

      showModal(
        'success',
        'Photo Updated',
        'Your profile picture has been uploaded successfully.'
      )
    } catch (error) {
      showModal(
        'error',
        'Photo Upload Failed',
        error.response?.data?.message ||
          error.message ||
          'Unable to upload your profile photo.'
      )
    } finally {
      setUploading(false)
    }
  }

  const handleRemovePhoto = async () => {
    if (isOfflineMode || !navigator.onLine || !profilePhoto) return

    setRemovingPhoto(true)

    try {
      const response = await API.delete('/auth/remove-profile-photo')

      setProfilePhoto('')

      const updatedUser = {
        ...user,
        profilePhoto: ''
      }

      updateUserStorage(updatedUser)
      await updateProfileCache(updatedUser)

      showModal(
        'success',
        'Photo Removed',
        response.data.message || 'Your profile photo has been removed.'
      )
    } catch (error) {
      showModal(
        'error',
        'Remove Failed',
        error.response?.data?.message || 'Unable to remove your profile photo.'
      )
    } finally {
      setRemovingPhoto(false)
    }
  }

  // ---------------- CHANGE PASSWORD ----------------

  const handlePasswordSubmit = async e => {
    e.preventDefault()

    if (isOfflineMode || !navigator.onLine) return

    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      showModal(
        'error',
        'Password Mismatch',
        'New password and confirm password do not match.'
      )
      return
    }

    if (passwordData.newPassword.length < 8) {
      showModal(
        'error',
        'Weak Password',
        'New password must contain at least 8 characters.'
      )
      return
    }

    setChangingPassword(true)

    try {
      const response = await API.put('/auth/change-password', passwordData)

      if (response.data.token) {
        localStorage.setItem('userToken', response.data.token)
      }

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: ''
      })

      showModal(
        'success',
        'Password Changed',
        'Your account password has been changed successfully.'
      )
    } catch (error) {
      showModal(
        'error',
        'Password Update Failed',
        error.response?.data?.message || 'Unable to change your password.'
      )
    } finally {
      setChangingPassword(false)
    }
  }

  const togglePassword = field => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }))
  }

  // ---------------- DISPLAY HELPERS ----------------

  const fullName =
    `${formData.firstName} ${formData.lastName}`.trim() || 'Student'

  const initials =
    `${formData.firstName?.[0] || ''}${
      formData.lastName?.[0] || ''
    }`.toUpperCase() || 'S'

  const sectionHeading = (icon, title, subtitle, color) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '13px',
        marginBottom: '24px'
      }}
    >
      <div
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '14px',
          background: `${color}18`,
          color,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0
        }}
      >
        {icon}
      </div>

      <div>
        <h2
          style={{
            margin: 0,
            fontSize: '19px',
            fontWeight: 750,
            color: colors.text
          }}
        >
          {title}
        </h2>

        <p
          style={{
            color: colors.muted,
            fontSize: '12px',
            margin: '5px 0 0'
          }}
        >
          {subtitle}
        </p>
      </div>
    </div>
  )

  const detailItem = (label, value, icon) => (
    <div
      style={{
        padding: '15px',
        borderRadius: '13px',
        background: colors.cardSecondary,
        border: `1px solid ${colors.border}`,
        minWidth: 0
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: colors.muted,
          fontSize: '12px',
          fontWeight: 650,
          marginBottom: '9px'
        }}
      >
        {icon}
        {label}
      </div>

      <div
        style={{
          color: colors.text,
          fontSize: '14px',
          fontWeight: 650,
          overflowWrap: 'anywhere'
        }}
      >
        {value || 'Not added'}
      </div>
    </div>
  )

  const inputField = (label, name, placeholder, icon = null) => (
    <div>
      <label style={labelStyle}>{label}</label>

      <div style={{ position: 'relative' }}>
        {icon && (
          <span
            style={{
              position: 'absolute',
              left: '13px',
              top: '14px',
              color: colors.muted,
              display: 'flex'
            }}
          >
            {icon}
          </span>
        )}

        <input
          style={{
            ...inputStyle,
            paddingLeft: icon ? '41px' : '15px'
          }}
          name={name}
          value={formData[name]}
          onChange={handleChange}
          placeholder={placeholder}
        />
      </div>
    </div>
  )

  // ---------------- LOADING ----------------

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: colors.page,
          display: 'grid',
          placeItems: 'center',
          color: colors.primary,
          fontWeight: 700
        }}
      >
        Loading your profile...
      </div>
    )
  }

  const sectionTitleStyle = {
    fontSize: '18px',
    fontWeight: '700',
    color: isDark ? '#F1F5F9' : '#1E293B',
    marginBottom: '18px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  }

  // ---------------- UI ----------------

  return (
    <div
      className='dashboard-layout'
      style={{
        background: colors.page,
        minHeight: '100vh'
      }}
    >
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main
          className='dashboard-content'
          style={{
            background: colors.page,
            color: colors.text,
            minHeight: 'calc(100vh - 70px)'
          }}
        >
          {/* OFFLINE BANNER */}

          {isOfflineMode && (
            <div
              role='status'
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '11px',
                padding: '13px 16px',
                marginBottom: '20px',
                borderRadius: '12px',
                border: `1px solid ${isDark ? '#854D0E' : '#FDE68A'}`,
                background: isDark ? '#422006' : '#FFFBEB',
                color: isDark ? '#FDE68A' : '#92400E',
                fontSize: '13px',
                lineHeight: 1.5
              }}
            >
              <WifiOff size={18} style={{ flexShrink: 0 }} />

              <span>
                You're offline. Your saved profile is available in read-only
                mode. Connect to the internet to edit your profile.
              </span>
            </div>
          )}

          {/* PAGE HEADER */}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '15px',
              marginBottom: '25px'
            }}
          >
            <div>
              <span
                style={{
                  color: colors.primary,
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '2px'
                }}
              >
                ACCOUNT SETTINGS
              </span>

              <h1
                style={{
                  fontSize: 'clamp(25px, 4vw, 32px)',
                  fontWeight: 800,
                  color: colors.text,
                  margin: '7px 0'
                }}
              >
                My Profile
              </h1>

              <p style={{ color: colors.muted, margin: 0, fontSize: '14px' }}>
                Manage your personal information and account details.
              </p>
            </div>

            <button
              type='button'
              onClick={() => navigate('/dashboard')}
              style={{
                border: `1px solid ${colors.border}`,
                background: colors.card,
                borderRadius: '12px',
                padding: '11px 17px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: colors.text,
                fontWeight: 650,
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={17} />
              Dashboard
            </button>
          </div>

          {/* CENTER PROFILE PHOTO */}

          <section
            style={{
              ...cardStyle,
              textAlign: 'center',
              padding: '35px 20px 30px',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: '240px',
                height: '240px',
                borderRadius: '50%',
                background: `${colors.primary}0D`,
                top: '-145px',
                left: '-75px'
              }}
            />

            <div
              style={{
                position: 'relative',
                zIndex: 1
              }}
            >
              <div
                style={{
                  width: '180px',
                  height: '180px',
                  margin: '0 auto 20px',
                  padding: '6px',
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  boxShadow: '0 12px 35px rgba(108,99,255,0.20)',
                  position: 'relative'
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: isDark ? '#374151' : '#F0EEFF',
                    display: 'grid',
                    placeItems: 'center',
                    border: `4px solid ${colors.card}`
                  }}
                >
                  {profilePhoto ? (
                    <img
                      src={profilePhoto}
                      alt='Profile'
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                    />
                  ) : (
                    <span
                      style={{
                        fontSize: '48px',
                        fontWeight: 800,
                        color: colors.primary
                      }}
                    >
                      {initials}
                    </span>
                  )}
                </div>

                <label
                  title={
                    isOfflineMode
                      ? 'Photo changes are unavailable offline'
                      : 'Change profile photo'
                  }
                  style={{
                    position: 'absolute',
                    right: '3px',
                    bottom: '8px',
                    width: '43px',
                    height: '43px',
                    borderRadius: '50%',
                    background: isOfflineMode ? colors.muted : colors.primary,
                    color: '#FFFFFF',
                    border: `4px solid ${colors.card}`,
                    display: 'grid',
                    placeItems: 'center',
                    cursor: isOfflineMode ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 12px rgba(108,99,255,0.25)',
                    opacity: isOfflineMode ? 0.55 : 1,
                    pointerEvents: isOfflineMode ? 'none' : 'auto'
                  }}
                >
                  <Camera size={19} />

                  <input
                    type='file'
                    accept='image/*'
                    onChange={handleImageSelect}
                    disabled={isOfflineMode}
                    hidden
                  />
                </label>
              </div>

              {profilePhoto && (
                <button
                  type='button'
                  onClick={handleRemovePhoto}
                  disabled={removingPhoto || isOfflineMode}
                  style={{
                    marginTop: '2px',
                    padding: '9px 17px',
                    borderRadius: '10px',
                    border: `1px solid ${isDark ? '#7F1D1D' : '#FECACA'}`,
                    background: isDark ? '#451A1A' : '#FEF2F2',
                    color: isDark ? '#FCA5A5' : '#DC2626',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor:
                      removingPhoto || isOfflineMode
                        ? 'not-allowed'
                        : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    opacity: removingPhoto || isOfflineMode ? 0.5 : 1
                  }}
                >
                  <Trash2 size={15} />
                  {removingPhoto ? 'Removing...' : 'Remove Photo'}
                </button>
              )}

              <h2
                style={{
                  fontSize: '25px',
                  fontWeight: 800,
                  color: colors.text,
                  margin: '9px'
                }}
              >
                {fullName}
              </h2>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  color: colors.muted,
                  fontSize: '14px'
                }}
              >
                <Mail size={15} />
                {formData.email}
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  marginTop: '17px',
                  padding: '8px 15px',
                  borderRadius: '30px',
                  background: colors.successBg,
                  color: colors.successText,
                  fontSize: '12px',
                  fontWeight: 750
                }}
              >
                <ShieldCheck size={15} />
                {user?.status || 'Active'} Account
              </div>

              <p
                style={{
                  fontSize: '12px',
                  color: colors.muted,
                  margin: '17px 0 0'
                }}
              >
                <Camera
                  size={13}
                  style={{
                    verticalAlign: 'middle',
                    marginRight: '5px'
                  }}
                />
                {isOfflineMode
                  ? 'Profile photo changes are available when online'
                  : 'Click the camera icon to update your profile picture'}
              </p>
            </div>
          </section>

          {/* PERSONAL INFORMATION */}

          <section style={cardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '15px',
                marginBottom: '24px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '13px'
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '14px',
                    background: `${colors.primary}18`,
                    color: colors.primary,
                    display: 'grid',
                    placeItems: 'center'
                  }}
                >
                  <UserRound size={22} />
                </div>

                <div>
                  <h2
                    style={{
                      ...sectionTitleStyle,
                      color: colors.text,
                      margin: 0,
                      fontSize: '19px'
                    }}
                  >
                    Personal Information
                  </h2>

                  <p
                    style={{
                      color: colors.muted,
                      fontSize: '12px',
                      margin: '5px 0 0'
                    }}
                  >
                    Your basic account and contact information
                  </p>
                </div>
              </div>

              {!isEditing && (
                <button
                  type='button'
                  onClick={handleEdit}
                  disabled={isOfflineMode}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 17px',
                    border: 'none',
                    borderRadius: '11px',
                    background: isOfflineMode ? colors.muted : colors.primary,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: isOfflineMode ? 'not-allowed' : 'pointer',
                    opacity: isOfflineMode ? 0.55 : 1
                  }}
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              )}
            </div>

            {!isEditing ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                  gap: '14px'
                }}
              >
                {detailItem(
                  'First Name',
                  formData.firstName,
                  <UserRound size={15} />
                )}

                {detailItem(
                  'Last Name',
                  formData.lastName,
                  <UserRound size={15} />
                )}

                {detailItem(
                  'Email Address',
                  formData.email,
                  <Mail size={15} />
                )}

                {detailItem(
                  'Mobile Number',
                  formData.mobileNumber,
                  <Phone size={15} />
                )}
              </div>
            ) : (
              <form id='profile-edit-form' onSubmit={handleProfileSubmit}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                    gap: '22px'
                  }}
                >
                  {inputField('First Name *', 'firstName', 'Enter first name')}

                  {inputField('Last Name', 'lastName', 'Enter last name')}

                  <div>
                    <label style={labelStyle}>Email Address</label>

                    <div style={{ position: 'relative' }}>
                      <Mail
                        size={17}
                        color={colors.muted}
                        style={{
                          position: 'absolute',
                          left: '13px',
                          top: '14px'
                        }}
                      />

                      <input
                        style={{
                          ...inputStyle,
                          paddingLeft: '40px',
                          background: colors.disabled,
                          cursor: 'not-allowed'
                        }}
                        value={formData.email}
                        readOnly
                      />
                    </div>

                    <small style={{ color: colors.muted }}>
                      Email address cannot be changed.
                    </small>
                  </div>

                  {inputField(
                    'Mobile Number',
                    'mobileNumber',
                    '+919876543210',
                    <Phone size={17} />
                  )}
                </div>
              </form>
            )}
          </section>

          {/* ACADEMIC INFORMATION */}

          <section style={cardStyle}>
            {sectionHeading(
              <GraduationCap size={24} />,
              'Academic Information',
              'Your education, institution and study details',
              colors.secondary
            )}

            {!isEditing ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                  gap: '14px'
                }}
              >
                {detailItem(
                  'Education Type',
                  formData.educationType,
                  <GraduationCap size={15} />
                )}

                {detailItem(
                  'Institution',
                  formData.institution,
                  <Building2 size={15} />
                )}

                {detailItem('Course', formData.course, <BookOpen size={15} />)}

                {detailItem(
                  'Class',
                  formData.className,
                  <BookOpen size={15} />
                )}

                {detailItem(
                  'Semester',
                  formData.semester,
                  <GraduationCap size={15} />
                )}

                {detailItem(
                  'Academic Year',
                  formData.academicYear,
                  <CalendarDays size={15} />
                )}
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                  gap: '22px'
                }}
              >
                <div>
                  <label style={labelStyle}>Education Type</label>

                  <select
                    style={inputStyle}
                    name='educationType'
                    value={formData.educationType}
                    onChange={handleChange}
                  >
                    <option>School</option>
                    <option>College</option>
                    <option>University</option>
                    <option>Coaching</option>
                    <option>Competitive Exam</option>
                    <option>Self Study</option>
                  </select>
                </div>

                {inputField(
                  'Institution',
                  'institution',
                  'Enter institution name',
                  <Building2 size={17} />
                )}

                {inputField(
                  'Course',
                  'course',
                  'e.g. MCA, B.Tech',
                  <BookOpen size={17} />
                )}

                {inputField('Class', 'className', 'Enter class')}

                {inputField(
                  'Semester',
                  'semester',
                  'e.g. Semester 1',
                  <GraduationCap size={17} />
                )}

                {inputField(
                  'Academic Year',
                  'academicYear',
                  'e.g. 2026-2027',
                  <CalendarDays size={17} />
                )}
              </div>
            )}

            {/* SAVE AND CANCEL BUTTONS */}

            {isEditing && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginTop: '28px',
                  paddingTop: '22px',
                  borderTop: `1px solid ${colors.border}`
                }}
              >
                <button
                  type='button'
                  onClick={handleCancelEdit}
                  disabled={saving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 19px',
                    borderRadius: '11px',
                    border: `1px solid ${colors.border}`,
                    background: colors.card,
                    color: colors.text,
                    fontWeight: 650,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.7 : 1
                  }}
                >
                  <XCircle size={17} />
                  Cancel
                </button>

                <button
                  type='submit'
                  form='profile-edit-form'
                  disabled={saving || isOfflineMode}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 21px',
                    borderRadius: '11px',
                    border: 'none',
                    background: colors.primary,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: saving || isOfflineMode ? 'not-allowed' : 'pointer',
                    opacity: saving || isOfflineMode ? 0.7 : 1
                  }}
                >
                  <Save size={17} />
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            )}
          </section>

          {/* CHANGE PASSWORD */}

          <section style={cardStyle}>
            {sectionHeading(
              <LockKeyhole size={22} />,
              'Security & Password',
              'Keep your account secure by updating your password',
              colors.accent
            )}

            <form onSubmit={handlePasswordSubmit}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                  gap: '22px'
                }}
              >
                {[
                  {
                    name: 'currentPassword',
                    label: 'Current Password',
                    field: 'current'
                  },
                  {
                    name: 'newPassword',
                    label: 'New Password',
                    field: 'new'
                  },
                  {
                    name: 'confirmNewPassword',
                    label: 'Confirm New Password',
                    field: 'confirm'
                  }
                ].map(item => (
                  <div key={item.name}>
                    <label style={labelStyle}>{item.label}</label>

                    <div style={{ position: 'relative' }}>
                      <input
                        style={{
                          ...inputStyle,
                          paddingRight: '45px',
                          opacity: isOfflineMode ? 0.6 : 1
                        }}
                        type={showPasswords[item.field] ? 'text' : 'password'}
                        name={item.name}
                        value={passwordData[item.name]}
                        onChange={e =>
                          setPasswordData(prev => ({
                            ...prev,
                            [item.name]: e.target.value
                          }))
                        }
                        minLength={item.field === 'current' ? undefined : 8}
                        required
                        disabled={isOfflineMode}
                      />

                      <button
                        type='button'
                        onClick={() => togglePassword(item.field)}
                        disabled={isOfflineMode}
                        style={{
                          position: 'absolute',
                          right: '13px',
                          top: '12px',
                          border: 'none',
                          background: 'transparent',
                          color: colors.muted,
                          cursor: isOfflineMode ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {showPasswords[item.field] ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  color: colors.muted,
                  fontSize: '12px',
                  marginTop: '17px'
                }}
              >
                <ShieldCheck size={16} color={colors.secondary} />
                New password must contain at least 8 characters.
              </div>

              <button
                type='submit'
                disabled={changingPassword || isOfflineMode}
                style={{
                  marginTop: '23px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '13px 22px',
                  border: 'none',
                  borderRadius: '12px',
                  background: isDark ? '#374151' : '#252542',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  cursor:
                    changingPassword || isOfflineMode
                      ? 'not-allowed'
                      : 'pointer',
                  opacity: changingPassword || isOfflineMode ? 0.5 : 1
                }}
              >
                <LockKeyhole size={17} />
                {changingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </section>

          <div
            style={{
              textAlign: 'center',
              color: colors.muted,
              fontSize: '12px',
              padding: '5px 0 20px'
            }}
          >
            Your StudyFlow profile, your learning identity.
          </div>
        </main>
      </div>

      {/* ---------------- IMAGE CROP MODAL ---------------- */}

      {imageSrc && !isOfflineMode && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(10,15,30,0.78)',
            display: 'grid',
            placeItems: 'center',
            padding: '15px'
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '450px',
              background: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 20px 70px rgba(0,0,0,0.3)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '17px 20px',
                borderBottom: `1px solid ${colors.border}`
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: colors.text, fontSize: '17px' }}>
                  Crop Profile Photo
                </h3>

                <p
                  style={{
                    margin: '4px 0 0',
                    color: colors.muted,
                    fontSize: '12px'
                  }}
                >
                  Adjust your photo before uploading
                </p>
              </div>

              <button
                type='button'
                onClick={() => setImageSrc(null)}
                disabled={uploading}
                style={{
                  border: 'none',
                  background: colors.cardSecondary,
                  color: colors.text,
                  borderRadius: '50%',
                  width: '35px',
                  height: '35px',
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                position: 'relative',
                height: '310px',
                background: '#171923'
              }}
            >
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape='round'
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            <div style={{ padding: '18px 20px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: colors.text,
                  fontSize: '13px',
                  fontWeight: 650
                }}
              >
                <ZoomIn size={18} />
                Zoom
                <input
                  type='range'
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={e => setZoom(Number(e.target.value))}
                  style={{
                    flex: 1,
                    accentColor: colors.primary
                  }}
                />
              </label>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  marginTop: '20px'
                }}
              >
                <button
                  type='button'
                  onClick={() => setImageSrc(null)}
                  disabled={uploading}
                  style={{
                    padding: '10px 17px',
                    borderRadius: '10px',
                    border: `1px solid ${colors.border}`,
                    background: colors.card,
                    color: colors.text,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>

                <button
                  type='button'
                  onClick={handleCropSave}
                  disabled={uploading || isOfflineMode}
                  style={{
                    padding: '10px 19px',
                    borderRadius: '10px',
                    border: 'none',
                    background: colors.primary,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    opacity: uploading ? 0.7 : 1
                  }}
                >
                  {uploading ? 'Uploading...' : 'Crop & Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- SMALL MESSAGE MODAL ---------------- */}

      {modal.open && (
        <div
          onClick={closeModal}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(10,15,30,0.55)',
            display: 'grid',
            placeItems: 'center',
            padding: '15px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '350px',
              background: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: '18px',
              padding: '25px 22px',
              textAlign: 'center',
              boxShadow: '0 18px 55px rgba(0,0,0,0.22)'
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                margin: '0 auto 13px',
                display: 'grid',
                placeItems: 'center',
                background:
                  modal.type === 'success' ? colors.successBg : colors.dangerBg,
                color:
                  modal.type === 'success'
                    ? colors.successText
                    : colors.dangerText
              }}
            >
              {modal.type === 'success' ? (
                <CheckCircle2 size={25} />
              ) : (
                <XCircle size={25} />
              )}
            </div>

            <h3
              style={{
                margin: '0 0 8px',
                color: colors.text,
                fontSize: '18px',
                fontWeight: 750
              }}
            >
              {modal.title}
            </h3>

            <p
              style={{
                margin: '0 0 20px',
                color: colors.muted,
                fontSize: '13px',
                lineHeight: 1.6
              }}
            >
              {modal.message}
            </p>

            <button
              type='button'
              onClick={closeModal}
              style={{
                width: '100%',
                padding: '11px',
                border: 'none',
                borderRadius: '10px',
                background: colors.primary,
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Profile
