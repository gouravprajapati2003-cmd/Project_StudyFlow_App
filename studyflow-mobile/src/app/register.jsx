import { useState } from 'react'
import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import {
  GraduationCap,
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft
} from 'lucide-react-native'
import { useAppTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import API from '../services/api'

const coral = '#E97860'
const teal = '#168F83'

export default function RegisterScreen () {
  const router = useRouter()
  const { colors: themeColors } = useAppTheme()
  const { saveSession } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const colors = {
    background: themeColors.background,
    card: themeColors.card,
    text: themeColors.text,
    secondary: themeColors.secondary,
    border: themeColors.border,
    input: themeColors.input
  }

  const handleRegister = async () => {
    const cleanName = fullName.trim()
    const cleanEmail = email.trim().toLowerCase()
    const cleanPhone = phone.trim()

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanPhone ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert('Missing Details', 'Please fill in all fields.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.')
      return
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      Alert.alert(
        'Invalid Phone',
        'Please enter a valid 10-digit phone number.'
      )
      return
    }

    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Both passwords must match.')
      return
    }

    if (isLoading) return

    const nameParts = cleanName.split(/\s+/)
    const firstName = nameParts.shift()
    const lastName = nameParts.join(' ')

    try {
      setIsLoading(true)

      const response = await API.post('/auth/register', {
        firstName,
        lastName,
        email: cleanEmail,
        mobileNumber: `+91${cleanPhone}`,
        password
      })

      const data = response.data
      const authToken = data?.token || data?.data?.token
      const userData = data?.user || data?.data?.user

      if (!authToken || !userData) {
        throw new Error('Invalid registration response from server.')
      }

      await saveSession(authToken, userData)

      router.replace('/(tabs)')
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Unable to create account. Please try again.'

      Alert.alert('Registration Failed', message)
    } finally {
      setIsLoading(false)
    }
  }

  const renderInput = ({
    label,
    placeholder,
    value,
    onChangeText,
    icon: Icon,
    keyboardType = 'default',
    secureTextEntry = false,
    rightAction,
    maxLength,
    autoCapitalize
  }) => (
    <>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.input,
            borderColor: colors.border
          }
        ]}
      >
        <Icon size={19} color={colors.secondary} />

        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={colors.secondary}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={
            autoCapitalize ||
            (keyboardType === 'email-address' ? 'none' : 'words')
          }
          autoCorrect={false}
          secureTextEntry={secureTextEntry}
          maxLength={maxLength}
          editable={!isLoading}
        />

        {rightAction}
      </View>
    </>
  )

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.replace('/login')}
              disabled={isLoading}
            >
              <ArrowLeft size={19} color={colors.text} />

              <Text style={[styles.backText, { color: colors.text }]}>
                Back to Login
              </Text>
            </TouchableOpacity>

            <View style={styles.logoRow}>
              <View style={styles.logoIcon}>
                <GraduationCap size={28} color='#FFFFFF' strokeWidth={2.2} />
              </View>

              <Text style={[styles.logoText, { color: colors.text }]}>
                Study<Text style={{ color: coral }}>Flow</Text>
              </Text>
            </View>

            <View style={styles.headingContainer}>
              <Text style={[styles.heading, { color: colors.text }]}>
                Create Account
              </Text>

              <Text style={[styles.subtitle, { color: colors.secondary }]}>
                Start organizing your learning journey today.
              </Text>
            </View>

            <View
              style={[
                styles.formCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border
                }
              ]}
            >
              {renderInput({
                label: 'Full Name',
                placeholder: 'Enter your full name',
                value: fullName,
                onChangeText: setFullName,
                icon: UserRound
              })}

              {renderInput({
                label: 'Email Address',
                placeholder: 'Enter your email',
                value: email,
                onChangeText: setEmail,
                icon: Mail,
                keyboardType: 'email-address'
              })}

              {renderInput({
                label: 'Phone Number',
                placeholder: 'Enter 10-digit phone number',
                value: phone,
                onChangeText: value => setPhone(value.replace(/\D/g, '')),
                icon: Phone,
                keyboardType: 'phone-pad',
                maxLength: 10
              })}

              {renderInput({
                label: 'Password',
                placeholder: 'Create a password',
                value: password,
                onChangeText: setPassword,
                icon: LockKeyhole,
                secureTextEntry: !showPassword,
                rightAction: (
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={10}
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff size={19} color={colors.secondary} />
                    ) : (
                      <Eye size={19} color={colors.secondary} />
                    )}
                  </TouchableOpacity>
                )
              })}

              {renderInput({
                label: 'Confirm Password',
                placeholder: 'Re-enter your password',
                value: confirmPassword,
                onChangeText: setConfirmPassword,
                icon: LockKeyhole,
                secureTextEntry: !showConfirmPassword,
                rightAction: (
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    hitSlop={10}
                    disabled={isLoading}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} color={colors.secondary} />
                    ) : (
                      <Eye size={19} color={colors.secondary} />
                    )}
                  </TouchableOpacity>
                )
              })}

              <TouchableOpacity
                style={[
                  styles.registerButton,
                  isLoading && styles.registerButtonDisabled
                ]}
                onPress={handleRegister}
                activeOpacity={0.85}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color='#FFFFFF' />
                ) : (
                  <>
                    <Text style={styles.registerButtonText}>
                      Create Account
                    </Text>

                    <ArrowRight size={19} color='#FFFFFF' />
                  </>
                )}
              </TouchableOpacity>

              <View style={styles.loginRow}>
                <Text style={[styles.loginText, { color: colors.secondary }]}>
                  Already have an account?
                </Text>

                <TouchableOpacity
                  onPress={() => router.replace('/login')}
                  disabled={isLoading}
                >
                  <Text style={styles.loginLink}> Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.footer, { color: colors.secondary }]}>
              Learn better. Plan smarter. Achieve more.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  safeArea: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 24
  },
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 22,
    gap: 8
  },
  backText: {
    fontSize: 13,
    fontWeight: '600'
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 27
  },
  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: coral,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  logoText: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -1
  },
  headingContainer: {
    alignItems: 'center',
    marginBottom: 24
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7
  },
  subtitle: {
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center'
  },
  formCard: {
    padding: 21,
    borderRadius: 22,
    borderWidth: 1
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9
  },
  inputContainer: {
    height: 52,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18
  },
  input: {
    flex: 1,
    fontSize: 14,
    marginLeft: 10,
    paddingVertical: 9
  },
  registerButton: {
    height: 54,
    borderRadius: 13,
    backgroundColor: coral,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 5
  },
  registerButtonDisabled: {
    opacity: 0.7
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800'
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22
  },
  loginText: {
    fontSize: 13
  },
  loginLink: {
    color: teal,
    fontSize: 13,
    fontWeight: '800'
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 24
  }
})
