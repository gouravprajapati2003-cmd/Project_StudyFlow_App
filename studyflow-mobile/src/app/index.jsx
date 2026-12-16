import { useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { useAuth } from '../context/AuthContext'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { GraduationCap } from 'lucide-react-native'
import { useAppTheme } from '../context/ThemeContext'

const coral = '#E97860'
const teal = '#168F83'

const features = [
  {
    icon: '📅',
    title: 'Smart Timetable',
    description:
      'Organize your study sessions and create a balanced daily study schedule.'
  },
  {
    icon: '📚',
    title: 'Subject Manager',
    description:
      'Manage all your subjects, track progress and keep your learning organized.'
  },
  {
    icon: '✅',
    title: 'Task Planner',
    description:
      'Create tasks, set priorities and stay on top of your daily goals.'
  },
  {
    icon: '📊',
    title: 'Progress Analytics',
    description:
      'Understand your productivity and track your study performance.'
  },
  {
    icon: '🎯',
    title: 'Study Goals',
    description:
      'Set meaningful learning goals and stay motivated throughout your journey.'
  },
  {
    icon: '⏰',
    title: 'Time Management',
    description: 'Make better use of your time with a structured daily routine.'
  }
]

const benefits = [
  'Plan your day in one place',
  'Stay consistent with your routine',
  'Manage subjects and assignments',
  'Track your learning progress'
]

const steps = [
  {
    number: '01',
    icon: '👤',
    title: 'Create Your Account',
    description: 'Sign up and set up your personal StudyFlow workspace.'
  },
  {
    number: '02',
    icon: '📝',
    title: 'Organize Your Studies',
    description: 'Add subjects, create tasks and plan your study schedule.'
  },
  {
    number: '03',
    icon: '🚀',
    title: 'Track Your Progress',
    description: 'Follow your routine, complete tasks and improve every day.'
  }
]

const testimonials = [
  {
    quote:
      'StudyFlow helps me keep my subjects and daily study tasks organized.',
    name: 'A Student',
    role: 'College Student',
    avatar: '🎓'
  },
  {
    quote: 'Having my schedule and tasks together makes planning much easier.',
    name: 'A Learner',
    role: 'Self Learner',
    avatar: '📖'
  },
  {
    quote: 'It gives me a simple way to stay consistent with my daily routine.',
    name: 'A Student',
    role: 'Exam Aspirant',
    avatar: '✨'
  }
]

export default function HomeScreen () {
  const router = useRouter()
  const { isAuthLoading } = useAuth()

  // Shared theme from ThemeContext
  const { isDark, colors: themeColors, setTheme } = useAppTheme()

  const darkMode = isDark

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const scrollRef = useRef(null)
  const sectionPositions = useRef({})

  // Use the same colors throughout the app
  const colors = {
    background: themeColors.background,
    surface: themeColors.card,
    text: themeColors.text,
    muted: themeColors.secondary,
    border: themeColors.border,
    soft: themeColors.soft,
    tealSoft: darkMode ? '#183A35' : '#E6F5F1'
  }

  const styles = createStyles(colors)
  if (isAuthLoading) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          {
            justifyContent: 'center',
            alignItems: 'center'
          }
        ]}
      >
        <ActivityIndicator size='large' color={coral} />
      </SafeAreaView>
    )
  }

  const navigateTo = path => {
    router.push(path)
  }

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark')
  }

  const goTo = section => {
    const position = sectionPositions.current[section]

    if (position !== undefined) {
      scrollRef.current?.scrollTo({
        y: position,
        animated: true
      })
    }
  }

  const submitContact = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Missing Information', 'Please fill in all fields.')
      return
    }

    Alert.alert(
      'Thank You!',
      'Your message has been prepared. Contact form delivery is not connected yet.'
    )

    setName('')
    setEmail('')
    setMessage('')
  }

  const recordSection = (section, y) => {
    sectionPositions.current[section] = y
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {/* NAVBAR */}
        <View style={styles.navbar}>
          <TouchableOpacity
            style={styles.brand}
            onPress={() =>
              scrollRef.current?.scrollTo({
                y: 0,
                animated: true
              })
            }
          >
            <View style={styles.logoBox}>
              <GraduationCap size={25} color='#FFFFFF' strokeWidth={2.2} />
            </View>

            <Text style={styles.brandText}>
              Study<Text style={styles.brandAccent}>Flow</Text>
            </Text>
          </TouchableOpacity>

          <View style={styles.navActions}>
            <TouchableOpacity
              style={styles.themeButton}
              onPress={toggleTheme}
              activeOpacity={0.8}
            >
              <Text style={styles.themeIcon}>{darkMode ? '☀️' : '🌙'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => navigateTo('/login')}
            >
              <Text style={styles.loginButtonText}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* HERO */}
        <View
          style={styles.hero}
          onLayout={event => recordSection('home', event.nativeEvent.layout.y)}
        >
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>
              ✨ YOUR PERSONAL STUDY COMPANION
            </Text>
          </View>

          <Text style={styles.heroTitle}>
            Organize Your Studies,{' '}
            <Text style={styles.heroHighlight}>Achieve Your Goals.</Text>
          </Text>

          <Text style={styles.heroDescription}>
            Make every study session count. Plan your schedule, manage subjects,
            organize tasks and track your progress with StudyFlow.
          </Text>

          <View style={styles.heroButtons}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigateTo('/register')}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryButtonText}>
                Start Learning Free →
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => goTo('features')}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryButtonText}>Explore Features</Text>
            </TouchableOpacity>
          </View>

          {/* DASHBOARD PREVIEW */}
          <View style={styles.heroVisual}>
            <View style={styles.visualHeader}>
              <View>
                <Text style={styles.visualEyebrow}>YOUR WORKSPACE</Text>
                <Text style={styles.visualTitle}>Study Dashboard</Text>
              </View>

              <View style={styles.liveDot} />
            </View>

            <View style={styles.welcomeCard}>
              <View>
                <Text style={styles.welcomeSmall}>Welcome back 👋</Text>
                <Text style={styles.welcomeTitle}>Ready to learn?</Text>
                <Text style={styles.welcomeSub}>Make today productive.</Text>
              </View>

              <Text style={styles.welcomeEmoji}>📚</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>📖</Text>
                <Text style={styles.statNumber}>05</Text>
                <Text style={styles.statLabel}>Subjects</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>✅</Text>
                <Text style={styles.statNumber}>12</Text>
                <Text style={styles.statLabel}>Tasks</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>⏱️</Text>
                <Text style={styles.statNumber}>04h</Text>
                <Text style={styles.statLabel}>Study Time</Text>
              </View>
            </View>

            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Daily Progress</Text>
                <Text style={styles.progressPercent}>75%</Text>
              </View>

              <View style={styles.progressTrack}>
                <View style={styles.progressFill} />
              </View>

              <Text style={styles.progressCaption}>
                Keep going! You are making progress.
              </Text>
            </View>
          </View>

          <View style={styles.trustRow}>
            <Text style={styles.trustText}>📅 Plan better</Text>
            <Text style={styles.trustText}>🎯 Stay focused</Text>
            <Text style={styles.trustText}>📈 Grow daily</Text>
          </View>
        </View>

        {/* FEATURES */}
        <View
          style={styles.section}
          onLayout={event =>
            recordSection('features', event.nativeEvent.layout.y)
          }
        >
          <SectionHeading
            eyebrow='WHAT YOU GET'
            title='Everything You Need to'
            highlight='Study Smarter'
            description='A simple workspace to manage your academic life and build better study habits.'
            styles={styles}
          />

          <View style={styles.featureGrid}>
            {features.map(feature => (
              <View key={feature.title} style={styles.featureCard}>
                <View style={styles.featureIconBox}>
                  <Text style={styles.featureIcon}>{feature.icon}</Text>
                </View>

                <Text style={styles.featureTitle}>{feature.title}</Text>

                <Text style={styles.featureDescription}>
                  {feature.description}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ABOUT / BENEFITS */}
        <View
          style={[styles.section, styles.aboutSection]}
          onLayout={event => recordSection('about', event.nativeEvent.layout.y)}
        >
          <SectionHeading
            eyebrow='WHY STUDYFLOW'
            title='Make Your Study Time'
            highlight='More Meaningful'
            description='Bring your everyday study activities together and spend less time managing things and more time learning.'
            styles={styles}
          />

          <View style={styles.aboutVisual}>
            <Text style={styles.aboutEmoji}>🎯</Text>

            <Text style={styles.aboutVisualTitle}>
              Your Goals. Your Routine. Your Progress.
            </Text>

            <Text style={styles.aboutVisualText}>
              Build a learning routine that works for you.
            </Text>
          </View>

          <View style={styles.benefitList}>
            {benefits.map(benefit => (
              <View key={benefit} style={styles.benefitItem}>
                <View style={styles.checkCircle}>
                  <Text style={styles.checkText}>✓</Text>
                </View>

                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigateTo('/register')}
          >
            <Text style={styles.primaryButtonText}>Start Your Journey →</Text>
          </TouchableOpacity>
        </View>

        {/* HOW IT WORKS */}
        <View
          style={styles.section}
          onLayout={event => recordSection('how', event.nativeEvent.layout.y)}
        >
          <SectionHeading
            eyebrow='GETTING STARTED'
            title='Your Journey in'
            highlight='Three Simple Steps'
            description='Start organizing your academic life with just a few simple steps.'
            styles={styles}
          />

          {steps.map(step => (
            <View key={step.number} style={styles.stepCard}>
              <View style={styles.stepNumberBox}>
                <Text style={styles.stepNumber}>{step.number}</Text>
              </View>

              <View style={styles.stepContent}>
                <Text style={styles.stepIcon}>{step.icon}</Text>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDescription}>{step.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* TESTIMONIALS */}
        <View
          style={[styles.section, styles.testimonialSection]}
          onLayout={event =>
            recordSection('testimonials', event.nativeEvent.layout.y)
          }
        >
          <SectionHeading
            eyebrow='STUDENT EXPERIENCES'
            title='A Better Way to'
            highlight='Stay Organized'
            description='A simple study workspace designed around everyday student needs.'
            styles={styles}
          />

          {testimonials.map((item, index) => (
            <View key={`${item.name}-${index}`} style={styles.testimonialCard}>
              <Text style={styles.stars}>★★★★★</Text>
              <Text style={styles.quote}>“{item.quote}”</Text>

              <View style={styles.testimonialUser}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.avatar}</Text>
                </View>

                <View>
                  <Text style={styles.testimonialName}>{item.name}</Text>
                  <Text style={styles.testimonialRole}>{item.role}</Text>
                </View>
              </View>
            </View>
          ))}

          <Text style={styles.disclaimer}>
            Illustrative testimonials for the homepage preview.
          </Text>
        </View>

        {/* CONTACT */}
        <View
          style={styles.section}
          onLayout={event =>
            recordSection('contact', event.nativeEvent.layout.y)
          }
        >
          <SectionHeading
            eyebrow='GET IN TOUCH'
            title='We Would Love to'
            highlight='Hear From You'
            description='Have a question or suggestion? Send us a message.'
            styles={styles}
          />

          <View style={styles.contactCard}>
            <Text style={styles.inputLabel}>Your Name</Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder='Enter your name'
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <Text style={styles.inputLabel}>Email Address</Text>

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder='Enter your email'
              placeholderTextColor={colors.muted}
              keyboardType='email-address'
              autoCapitalize='none'
              style={styles.input}
            />

            <Text style={styles.inputLabel}>Your Message</Text>

            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder='Write your message...'
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={5}
              textAlignVertical='top'
              style={[styles.input, styles.messageInput]}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={submitContact}
            >
              <Text style={styles.primaryButtonText}>Send Message →</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <Text style={styles.ctaEyebrow}>YOUR NEXT CHAPTER STARTS HERE</Text>

          <Text style={styles.ctaTitle}>Ready to Make Every Day Count?</Text>

          <Text style={styles.ctaDescription}>
            Start building better study habits with StudyFlow.
          </Text>

          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => navigateTo('/register')}
          >
            <Text style={styles.ctaButtonText}>Get Started for Free →</Text>
          </TouchableOpacity>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.footerBrand}
            onPress={() =>
              scrollRef.current?.scrollTo({
                y: 0,
                animated: true
              })
            }
          >
            <View style={styles.logoBox}>
              <GraduationCap size={25} color='#FFFFFF' strokeWidth={2.2} />
            </View>

            <Text style={styles.brandText}>
              Study<Text style={styles.brandAccent}>Flow</Text>
            </Text>
          </TouchableOpacity>

          <Text style={styles.footerDescription}>
            Your personal companion for a more organized and productive learning
            journey.
          </Text>

          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={() => goTo('home')}>
              <Text style={styles.footerLink}>Home</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => goTo('features')}>
              <Text style={styles.footerLink}>Features</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => goTo('about')}>
              <Text style={styles.footerLink}>About</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => goTo('contact')}>
              <Text style={styles.footerLink}>Contact</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footerDivider} />

          <Text style={styles.copyright}>
            © {new Date().getFullYear()} StudyFlow. All rights reserved.
          </Text>

          <Text style={styles.footerMade}>Made for students, with ❤️</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function SectionHeading ({ eyebrow, title, highlight, description, styles }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionEyebrow}>{eyebrow}</Text>

      <Text style={styles.sectionTitle}>
        {title} <Text style={styles.sectionHighlight}>{highlight}</Text>
      </Text>

      <Text style={styles.sectionDescription}>{description}</Text>
    </View>
  )
}

function createStyles (c) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: c.background
    },
    scroll: {
      flex: 1,
      backgroundColor: c.background
    },
    scrollContent: {
      paddingBottom: 0
    },

    navbar: {
      minHeight: 68,
      paddingHorizontal: 19,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.surface
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9
    },
    logoBox: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: coral,
      alignItems: 'center',
      justifyContent: 'center'
    },
    brandText: {
      color: c.text,
      fontSize: 21,
      fontWeight: '900'
    },
    brandAccent: {
      color: coral
    },
    navActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9
    },
    themeButton: {
      height: 39,
      width: 39,
      borderRadius: 12,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    themeIcon: {
      fontSize: 18
    },
    loginButton: {
      paddingHorizontal: 17,
      paddingVertical: 10,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: coral
    },
    loginButtonText: {
      color: coral,
      fontWeight: '800',
      fontSize: 13
    },

    hero: {
      paddingHorizontal: 21,
      paddingTop: 42,
      paddingBottom: 29
    },
    heroBadge: {
      alignSelf: 'flex-start',
      backgroundColor: c.tealSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 30,
      marginBottom: 18
    },
    heroBadgeText: {
      color: teal,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.6
    },
    heroTitle: {
      fontSize: 37,
      lineHeight: 45,
      fontWeight: '900',
      color: c.text,
      letterSpacing: -1.2
    },
    heroHighlight: {
      color: coral
    },
    heroDescription: {
      color: c.muted,
      fontSize: 15,
      lineHeight: 24,
      marginTop: 15
    },
    heroButtons: {
      gap: 11,
      marginTop: 24
    },
    primaryButton: {
      minHeight: 49,
      paddingHorizontal: 19,
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: coral,
      alignItems: 'center',
      justifyContent: 'center'
    },
    primaryButtonText: {
      color: '#FFFFFF',
      fontWeight: '900',
      fontSize: 14
    },
    secondaryButton: {
      minHeight: 49,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface
    },
    secondaryButtonText: {
      color: c.text,
      fontWeight: '800',
      fontSize: 14
    },

    heroVisual: {
      backgroundColor: c.soft,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 22,
      padding: 15,
      marginTop: 34
    },
    visualHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 15
    },
    visualEyebrow: {
      color: c.muted,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1
    },
    visualTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '900',
      marginTop: 4
    },
    liveDot: {
      width: 10,
      height: 10,
      borderRadius: 10,
      backgroundColor: teal
    },
    welcomeCard: {
      borderRadius: 15,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    welcomeSmall: {
      color: c.muted,
      fontSize: 11,
      fontWeight: '700'
    },
    welcomeTitle: {
      color: c.text,
      fontSize: 19,
      fontWeight: '900',
      marginTop: 5
    },
    welcomeSub: {
      color: c.muted,
      fontSize: 11,
      marginTop: 4
    },
    welcomeEmoji: {
      fontSize: 36
    },
    statsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 10
    },
    statCard: {
      flex: 1,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 13,
      paddingVertical: 12,
      paddingHorizontal: 7,
      alignItems: 'center'
    },
    statIcon: {
      fontSize: 19
    },
    statNumber: {
      color: c.text,
      fontSize: 18,
      fontWeight: '900',
      marginTop: 6
    },
    statLabel: {
      color: c.muted,
      fontSize: 9,
      fontWeight: '700',
      marginTop: 3
    },
    progressCard: {
      backgroundColor: c.surface,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      marginTop: 10
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between'
    },
    progressTitle: {
      color: c.text,
      fontSize: 12,
      fontWeight: '800'
    },
    progressPercent: {
      color: teal,
      fontSize: 12,
      fontWeight: '900'
    },
    progressTrack: {
      height: 7,
      backgroundColor: c.border,
      borderRadius: 10,
      overflow: 'hidden',
      marginTop: 11
    },
    progressFill: {
      width: '75%',
      height: '100%',
      backgroundColor: teal,
      borderRadius: 10
    },
    progressCaption: {
      color: c.muted,
      fontSize: 10,
      marginTop: 8
    },
    trustRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginTop: 22,
      gap: 9
    },
    trustText: {
      color: c.muted,
      fontSize: 11,
      fontWeight: '800'
    },

    section: {
      paddingHorizontal: 21,
      paddingVertical: 42
    },
    sectionHeading: {
      alignItems: 'center',
      marginBottom: 27
    },
    sectionEyebrow: {
      color: teal,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1.3,
      marginBottom: 10
    },
    sectionTitle: {
      color: c.text,
      fontSize: 27,
      lineHeight: 34,
      fontWeight: '900',
      textAlign: 'center',
      letterSpacing: -0.5
    },
    sectionHighlight: {
      color: coral
    },
    sectionDescription: {
      color: c.muted,
      fontSize: 13,
      lineHeight: 21,
      textAlign: 'center',
      marginTop: 11
    },

    featureGrid: {
      gap: 12
    },
    featureCard: {
      padding: 18,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface
    },
    featureIconBox: {
      width: 46,
      height: 46,
      borderRadius: 13,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14
    },
    featureIcon: {
      fontSize: 23
    },
    featureTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '900'
    },
    featureDescription: {
      color: c.muted,
      fontSize: 12,
      lineHeight: 20,
      marginTop: 8
    },

    aboutSection: {
      backgroundColor: c.surface
    },
    aboutVisual: {
      backgroundColor: c.soft,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 19,
      padding: 23,
      alignItems: 'center',
      marginBottom: 23
    },
    aboutEmoji: {
      fontSize: 52,
      marginBottom: 12
    },
    aboutVisualTitle: {
      color: c.text,
      fontSize: 17,
      fontWeight: '900',
      textAlign: 'center'
    },
    aboutVisualText: {
      color: c.muted,
      fontSize: 12,
      marginTop: 8,
      textAlign: 'center'
    },
    benefitList: {
      gap: 16,
      marginBottom: 25
    },
    benefitItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11
    },
    checkCircle: {
      width: 25,
      height: 25,
      borderRadius: 20,
      backgroundColor: c.tealSoft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    checkText: {
      color: teal,
      fontSize: 15,
      fontWeight: '900'
    },
    benefitText: {
      color: c.text,
      fontSize: 13,
      fontWeight: '700',
      flex: 1
    },

    stepCard: {
      flexDirection: 'row',
      gap: 14,
      padding: 17,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      marginBottom: 12
    },
    stepNumberBox: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    stepNumber: {
      color: coral,
      fontSize: 14,
      fontWeight: '900'
    },
    stepContent: {
      flex: 1
    },
    stepIcon: {
      fontSize: 21,
      marginBottom: 8
    },
    stepTitle: {
      color: c.text,
      fontSize: 15,
      fontWeight: '900'
    },
    stepDescription: {
      color: c.muted,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 6
    },

    testimonialSection: {
      backgroundColor: c.surface
    },
    testimonialCard: {
      padding: 18,
      borderRadius: 16,
      backgroundColor: c.background,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 12
    },
    stars: {
      color: '#E7A642',
      fontSize: 17,
      letterSpacing: 2
    },
    quote: {
      color: c.text,
      fontSize: 13,
      lineHeight: 21,
      marginTop: 13
    },
    testimonialUser: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      marginTop: 17
    },
    avatar: {
      width: 39,
      height: 39,
      borderRadius: 25,
      backgroundColor: c.soft,
      alignItems: 'center',
      justifyContent: 'center'
    },
    avatarText: {
      fontSize: 19
    },
    testimonialName: {
      color: c.text,
      fontSize: 12,
      fontWeight: '900'
    },
    testimonialRole: {
      color: c.muted,
      fontSize: 10,
      marginTop: 3
    },
    disclaimer: {
      color: c.muted,
      fontSize: 10,
      textAlign: 'center',
      marginTop: 5
    },

    contactCard: {
      padding: 18,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border
    },
    inputLabel: {
      color: c.text,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 8,
      marginTop: 12
    },
    input: {
      minHeight: 47,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.background,
      color: c.text,
      paddingHorizontal: 13,
      fontSize: 13
    },
    messageInput: {
      minHeight: 115,
      paddingTop: 13,
      marginBottom: 17
    },

    ctaSection: {
      backgroundColor: coral,
      paddingHorizontal: 23,
      paddingVertical: 39,
      alignItems: 'center'
    },
    ctaEyebrow: {
      color: '#FFE8E0',
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1,
      textAlign: 'center'
    },
    ctaTitle: {
      color: '#FFFFFF',
      fontSize: 27,
      lineHeight: 34,
      fontWeight: '900',
      textAlign: 'center',
      marginTop: 13
    },
    ctaDescription: {
      color: '#FFF0EA',
      fontSize: 13,
      lineHeight: 21,
      textAlign: 'center',
      marginTop: 11
    },
    ctaButton: {
      backgroundColor: '#FFFFFF',
      paddingHorizontal: 22,
      paddingVertical: 14,
      borderRadius: 12,
      marginTop: 22
    },
    ctaButtonText: {
      color: coral,
      fontSize: 13,
      fontWeight: '900'
    },

    footer: {
      backgroundColor: c.soft,
      padding: 23,
      paddingTop: 28
    },
    footerBrand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9
    },
    footerDescription: {
      color: c.muted,
      fontSize: 12,
      lineHeight: 20,
      marginTop: 15
    },
    footerLinks: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 22,
      marginTop: 24
    },
    footerLink: {
      color: c.text,
      fontSize: 12,
      fontWeight: '800'
    },
    footerDivider: {
      height: 1,
      backgroundColor: c.border,
      marginTop: 24,
      marginBottom: 17
    },
    copyright: {
      color: c.muted,
      fontSize: 10,
      textAlign: 'center'
    },
    footerMade: {
      color: c.muted,
      fontSize: 10,
      textAlign: 'center',
      marginTop: 7
    }
  })
}
