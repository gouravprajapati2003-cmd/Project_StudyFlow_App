import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck
} from 'lucide-react-native'
import { useAppTheme } from '../context/ThemeContext'
import API from '../services/api'

const coral = '#E97860'
const teal = '#168F83'

export default function ForgotPasswordScreen () {
  const router = useRouter()
  const { isDark, colors: themeColors } = useAppTheme()

  const colors = {
    background: themeColors.background,
    surface: themeColors.card,
    text: themeColors.text,
    muted: themeColors.secondary || themeColors.muted,
    border: themeColors.border,
    soft: themeColors.soft,
    input: themeColors.input || themeColors.soft
  }

  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const showMessage = message => {
    Alert.alert('StudyFlow', message)
  }

  // STEP 1: Send OTP to email.
  const handleSendOTP = async () => {
    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail) {
      showMessage('Please enter your email address.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(cleanEmail)) {
      showMessage('Please enter a valid email address.')
      return
    }

    if (loading) return

    try {
      setLoading(true)

      const response = await API.post('/auth/forgot-password/email/send-otp', {
        email: cleanEmail
      })

      if (response.data?.success) {
        setEmail(cleanEmail)
        setOtp('')
        setResetToken('')
        setStep(2)

        showMessage(response.data.message || 'OTP request processed.')
      } else {
        showMessage(response.data?.message || 'Unable to send OTP.')
      }
    } catch (error) {
      showMessage(
        error.response?.data?.message || 'Unable to send OTP. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // STEP 2: Verify email OTP.
  const handleVerifyOTP = async () => {
    if (!/^[A-Za-z0-9]{6}$/.test(otp)) {
      showMessage('Please enter a valid 6-character OTP.')
      return
    }

    if (loading) return

    try {
      setLoading(true)

      const response = await API.post(
        '/auth/forgot-password/email/verify-otp',
        {
          email: email.trim().toLowerCase(),
          otp: otp.trim()
        }
      )

      const token = response.data?.resetToken || response.data?.data?.resetToken

      if (!response.data?.success || !token) {
        throw new Error(response.data?.message || 'OTP verification failed.')
      }

      setResetToken(token)
      setStep(3)

      showMessage('Email OTP verified successfully.')
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
          error.message ||
          'Unable to verify OTP.'
      )
    } finally {
      setLoading(false)
    }
  }

  // STEP 3: Reset password.
  const handleResetPassword = async () => {
    if (!password || !confirmPassword) {
      showMessage('Please fill in both password fields.')
      return
    }

    if (password.length < 8) {
      showMessage('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      showMessage('Passwords do not match.')
      return
    }

    if (!resetToken) {
      showMessage('Please verify your OTP again.')
      setStep(2)
      return
    }

    if (loading) return

    try {
      setLoading(true)

      const response = await API.post('/auth/forgot-password/reset', {
        email: email.trim().toLowerCase(),
        resetToken,
        newPassword: password,
        confirmPassword
      })

      if (response.data?.success) {
        Alert.alert(
          'Password Reset Successful',
          'Your password has been changed. Please login with your new password.',
          [
            {
              text: 'Login',
              onPress: () => router.replace('/login')
            }
          ],
          { cancelable: false }
        )
      } else {
        showMessage(response.data?.message || 'Password reset failed.')
      }
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
          'Unable to reset password. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleBack = () => {
    if (loading) return

    if (step === 3) {
      setStep(2)
      return
    }

    if (step === 2) {
      setOtp('')
      setStep(1)
      return
    }

    router.back()
  }

  const renderInput = ({
    icon: Icon,
    placeholder,
    value,
    onChangeText,
    secureTextEntry = false,
    keyboardType = 'default',
    maxLength,
    rightElement,
    autoCapitalize = 'none'
  }) => (
    <View
      style={[
        styles.inputWrapper,
        {
          backgroundColor: colors.input,
          borderColor: colors.border
        }
      ]}
    >
      <Icon size={20} color={colors.muted} />

      <TextInput
        style={[styles.input, { color: colors.text }]}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        editable={!loading}
      />

      {rightElement}
    </View>
  )

  const renderPasswordInput = ({
    placeholder,
    value,
    onChangeText,
    visible,
    onToggle
  }) => (
    <View
      style={[
        styles.inputWrapper,
        {
          backgroundColor: colors.input,
          borderColor: colors.border
        }
      ]}
    >
      <LockKeyhole size={20} color={colors.muted} />

      <TextInput
        style={[styles.input, { color: colors.text }]}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        autoCapitalize='none'
        autoCorrect={false}
        editable={!loading}
      />

      <Pressable onPress={onToggle} hitSlop={10} disabled={loading}>
        {visible ? (
          <EyeOff size={20} color={colors.muted} />
        ) : (
          <Eye size={20} color={colors.muted} />
        )}
      </Pressable>
    </View>
  )

  const renderPrimaryButton = (label, onPress) => (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.primaryButton,
        {
          backgroundColor: coral,
          opacity: pressed || loading ? 0.8 : 1
        }
      ]}
    >
      {loading ? (
        <ActivityIndicator color='#FFFFFF' />
      ) : (
        <>
          <Text style={styles.primaryButtonText}>{label}</Text>
          <ArrowRight size={19} color='#FFFFFF' />
        </>
      )}
    </Pressable>
  )

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {[1, 2, 3].map((item, index) => (
        <View key={item} style={styles.stepItem}>
          <View
            style={[
              styles.stepCircle,
              {
                backgroundColor: step >= item ? coral : colors.soft,
                borderColor: step >= item ? coral : colors.border
              }
            ]}
          >
            {step > item ? (
              <CheckCircle2 size={18} color='#FFFFFF' />
            ) : (
              <Text
                style={[
                  styles.stepNumber,
                  { color: step >= item ? '#FFFFFF' : colors.muted }
                ]}
              >
                {item}
              </Text>
            )}
          </View>

          {index < 2 && (
            <View
              style={[
                styles.stepLine,
                {
                  backgroundColor: step > item ? coral : colors.border
                }
              ]}
            />
          )}
        </View>
      ))}
    </View>
  )

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps='handled'
        >
          <Pressable
            onPress={handleBack}
            disabled={loading}
            style={[
              styles.backButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              }
            ]}
          >
            <ArrowLeft size={21} color={colors.text} />
            <Text style={[styles.backText, { color: colors.text }]}>Back</Text>
          </Pressable>

          <View style={styles.header}>
            <View style={styles.logoCircle}>
              <GraduationCap size={30} color='#FFFFFF' />
            </View>

            <Text style={[styles.brandName, { color: colors.text }]}>
              Study<Text style={{ color: coral }}>Flow</Text>
            </Text>

            <Text style={[styles.heading, { color: colors.text }]}>
              {step === 1
                ? 'Forgot Password?'
                : step === 2
                ? 'Verify Your Email'
                : 'Create New Password'}
            </Text>

            <Text style={[styles.subtitle, { color: colors.muted }]}>
              {step === 1
                ? 'Enter your registered email address and we will send you an OTP.'
                : step === 2
                ? `Enter the 6-character OTP sent to ${email}.`
                : 'Your email has been verified. Create a strong new password.'}
            </Text>
          </View>

          {renderStepIndicator()}

          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border
              }
            ]}
          >
            {step === 1 && (
              <>
                <View style={styles.iconHeading}>
                  <Mail size={21} color={coral} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Email Address
                  </Text>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Registered Email
                </Text>

                {renderInput({
                  icon: Mail,
                  placeholder: 'Enter your email address',
                  value: email,
                  onChangeText: setEmail,
                  keyboardType: 'email-address'
                })}

                <Text style={[styles.helperText, { color: colors.muted }]}>
                  We will send a verification code to this email address.
                </Text>

                {renderPrimaryButton('Send OTP', handleSendOTP)}
              </>
            )}

            {step === 2 && (
              <>
                <View style={styles.iconHeading}>
                  <ShieldCheck size={21} color={teal} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Email Verification
                  </Text>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Enter 6-character OTP
                </Text>

                {renderInput({
                  icon: ShieldCheck,
                  placeholder: 'Enter OTP',
                  value: otp,
                  onChangeText: value =>
                    setOtp(value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6)),
                  keyboardType: 'default',
                  maxLength: 6,
                  autoCapitalize: 'characters'
                })}

                <Text style={[styles.helperText, { color: colors.muted }]}>
                  OTP is valid for 5 minutes. Check your email inbox and spam
                  folder.
                </Text>

                {renderPrimaryButton('Verify OTP', handleVerifyOTP)}

                <Pressable
                  onPress={() => {
                    if (loading) return
                    setOtp('')
                    setResetToken('')
                    setStep(1)
                  }}
                  disabled={loading}
                  style={styles.secondaryAction}
                >
                  <Text style={[styles.secondaryActionText, { color: teal }]}>
                    Change Email Address
                  </Text>
                </Pressable>
              </>
            )}

            {step === 3 && (
              <>
                <View style={styles.iconHeading}>
                  <LockKeyhole size={21} color={coral} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    New Password
                  </Text>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Create Password
                </Text>

                {renderPasswordInput({
                  placeholder: 'Enter new password',
                  value: password,
                  onChangeText: setPassword,
                  visible: showPassword,
                  onToggle: () => setShowPassword(!showPassword)
                })}

                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Confirm Password
                </Text>

                {renderPasswordInput({
                  placeholder: 'Confirm new password',
                  value: confirmPassword,
                  onChangeText: setConfirmPassword,
                  visible: showConfirmPassword,
                  onToggle: () => setShowConfirmPassword(!showConfirmPassword)
                })}

                <Text style={[styles.helperText, { color: colors.muted }]}>
                  Password must contain at least 8 characters.
                </Text>

                {renderPrimaryButton('Reset Password', handleResetPassword)}
              </>
            )}
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.muted }]}>
              Remember your password?{' '}
            </Text>

            <Pressable
              onPress={() => router.replace('/login')}
              disabled={loading}
            >
              <Text style={styles.loginLink}>Login</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  keyboardView: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 30
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1
  },
  backText: {
    fontSize: 14,
    fontWeight: '600'
  },
  header: {
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 22
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: coral,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  brandName: {
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 20
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 8
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 26
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '700'
  },
  stepLine: {
    width: 48,
    height: 3,
    marginHorizontal: 7,
    borderRadius: 2
  },
  formCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 20
  },
  iconHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700'
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9
  },
  inputWrapper: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12
  },
  input: {
    flex: 1,
    minHeight: 52,
    fontSize: 14,
    paddingVertical: 10
  },
  helperText: {
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 22
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },
  secondaryAction: {
    alignItems: 'center',
    paddingVertical: 17
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '700'
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28
  },
  footerText: {
    fontSize: 13
  },
  loginLink: {
    color: coral,
    fontSize: 13,
    fontWeight: '800'
  }
})
