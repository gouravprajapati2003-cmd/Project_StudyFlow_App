import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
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
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight
} from 'lucide-react-native'
import { useAppTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import API from '../services/api'

const coral = '#E97860'
const teal = '#168F83'

export default function LoginScreen () {
  const router = useRouter()
  const { colors: themeColors } = useAppTheme()
  const { saveSession } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const colors = {
    background: themeColors.background,
    card: themeColors.card,
    text: themeColors.text,
    secondary: themeColors.secondary,
    border: themeColors.border,
    input: themeColors.input
  }

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail || !password.trim()) {
      Alert.alert('Missing Details', 'Please enter your email and password.')
      return
    }

    if (isLoading) return

    try {
      setIsLoading(true)

      const response = await API.post('/auth/login', {
        email: cleanEmail,
        password
      })

      const data = response.data
      const authToken = data?.token || data?.data?.token
      const userData = data?.user || data?.data?.user

      if (!authToken || !userData) {
        throw new Error('Invalid login response from server.')
      }

      await saveSession(authToken, userData)

      router.replace('/(tabs)')
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Unable to login. Please try again.'

      Alert.alert('Login Failed', message)
    } finally {
      setIsLoading(false)
    }
  }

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
            <View style={styles.logoRow}>
              <View style={styles.logoIcon}>
                <GraduationCap size={28} color='#FFFFFF' strokeWidth={2.2} />
              </View>

              <Text style={[styles.logoText, { color: colors.text }]}>
                Study<Text style={{ color: coral }}>Flow</Text>
              </Text>
            </View>

            <View style={styles.headingContainer}>
              <Text style={[styles.welcome, { color: colors.text }]}>
                Welcome Back!
              </Text>

              <Text style={[styles.subtitle, { color: colors.secondary }]}>
                Sign in to continue your learning journey.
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
              <Text style={[styles.label, { color: colors.text }]}>
                Email Address
              </Text>

              <View
                style={[
                  styles.inputContainer,
                  {
                    backgroundColor: colors.input,
                    borderColor: colors.border
                  }
                ]}
              >
                <Mail size={19} color={colors.secondary} />

                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder='Enter your email'
                  placeholderTextColor={colors.secondary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType='email-address'
                  autoCapitalize='none'
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>

              <Text style={[styles.label, { color: colors.text }]}>
                Password
              </Text>

              <View
                style={[
                  styles.inputContainer,
                  {
                    backgroundColor: colors.input,
                    borderColor: colors.border
                  }
                ]}
              >
                <LockKeyhole size={19} color={colors.secondary} />

                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder='Enter your password'
                  placeholderTextColor={colors.secondary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize='none'
                  editable={!isLoading}
                />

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
              </View>

              <View style={styles.optionsRow}>
                <TouchableOpacity
                  onPress={() => router.push('/forgot-password')}
                  disabled={isLoading}
                >
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.loginButton,
                  isLoading && styles.loginButtonDisabled
                ]}
                onPress={handleLogin}
                activeOpacity={0.85}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color='#FFFFFF' />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>Sign In</Text>
                    <ArrowRight size={19} color='#FFFFFF' />
                  </>
                )}
              </TouchableOpacity>

              <View style={styles.registerRow}>
                <Text
                  style={[styles.registerText, { color: colors.secondary }]}
                >
                  Don't have an account?
                </Text>

                <TouchableOpacity
                  onPress={() => router.push('/register')}
                  disabled={isLoading}
                >
                  <Text style={styles.registerLink}> Create Account</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.footer, { color: colors.secondary }]}>
              Organize your studies. Achieve your goals.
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
    paddingVertical: 30
  },
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 38
  },
  logoIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: coral,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  logoText: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -1
  },
  headingContainer: {
    alignItems: 'center',
    marginBottom: 28
  },
  welcome: {
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.7
  },
  subtitle: {
    fontSize: 14,
    marginTop: 9,
    textAlign: 'center'
  },
  formCard: {
    padding: 23,
    borderRadius: 22,
    borderWidth: 1
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10
  },
  inputContainer: {
    height: 54,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22
  },
  input: {
    flex: 1,
    fontSize: 14,
    marginLeft: 11,
    paddingVertical: 10
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: -3,
    marginBottom: 25
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800'
  },
  optionText: {
    fontSize: 12
  },
  forgotText: {
    color: coral,
    fontSize: 12,
    fontWeight: '700'
  },
  loginButton: {
    height: 54,
    borderRadius: 13,
    backgroundColor: coral,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  loginButtonDisabled: {
    opacity: 0.7
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800'
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 23
  },
  registerText: {
    fontSize: 13
  },
  registerLink: {
    color: teal,
    fontSize: 13,
    fontWeight: '800'
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 28
  }
})
