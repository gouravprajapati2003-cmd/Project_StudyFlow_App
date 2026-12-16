import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, View, Modal } from 'react-native'

import Svg, { Defs, LinearGradient, Stop, Rect, Path } from 'react-native-svg'

import * as SplashScreen from 'expo-splash-screen'
import { useAppTheme } from '../context/ThemeContext'

const MIN_SPLASH_DURATION = 1800

export default function AnimatedSplashOverlay ({ isReady }) {
  const { isDark } = useAppTheme()

  const [visible, setVisible] = useState(true)

  const startTime = useRef(null)

  const [fadeAnim] = useState(() => new Animated.Value(1))
  const [logoAnim] = useState(() => new Animated.Value(1))

  const [dotAnims] = useState(() => [
    new Animated.Value(0.55),
    new Animated.Value(0.55),
    new Animated.Value(0.55)
  ])

  const background = isDark ? '#171311' : '#F5F7FC'
  const primaryText = isDark ? '#FFFFFF' : '#263B40'
  const secondaryText = isDark ? '#B7C1C0' : '#647477'

  useEffect(() => {
    startTime.current = Date.now()
  }, [])

  // Logo pulse and loading dots animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(logoAnim, {
          toValue: 1.04,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(logoAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    )

    pulse.start()

    const dotAnimations = dotAnims.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 150),
          Animated.timing(dot, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true
          }),
          Animated.timing(dot, {
            toValue: 0.55,
            duration: 350,
            useNativeDriver: true
          }),
          Animated.delay((2 - index) * 150)
        ])
      )
    )

    dotAnimations.forEach(animation => animation.start())

    return () => {
      pulse.stop()
      dotAnimations.forEach(animation => animation.stop())
    }
  }, [logoAnim, dotAnims])

  // Hide splash after authentication is ready
  useEffect(() => {
    if (!isReady || !visible) return

    const elapsed = Date.now() - (startTime.current ?? Date.now())
    const remaining = Math.max(0, MIN_SPLASH_DURATION - elapsed)

    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 350,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true
      }).start(({ finished }) => {
        if (finished) {
          setVisible(false)
        }
      })
    }, remaining)

    return () => clearTimeout(timer)
  }, [isReady, visible, fadeAnim])

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType='none'
      statusBarTranslucent
      navigationBarTranslucent
      onShow={() => {
        SplashScreen.hideAsync().catch(() => {})
      }}
      onRequestClose={() => {}}
    >
      <Animated.View
        pointerEvents='auto'
        style={[
          styles.overlay,
          {
            backgroundColor: background,
            opacity: fadeAnim
          }
        ]}
      >
        <View style={styles.content}>
          {/* StudyFlow Logo */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [{ scale: logoAnim }]
              }
            ]}
          >
            <Svg width={88} height={88} viewBox='0 0 64 64'>
              <Defs>
                <LinearGradient id='studyflowBg' x1='0' y1='0' x2='1' y2='1'>
                  <Stop offset='0%' stopColor='#D67B65' />
                  <Stop offset='100%' stopColor='#2C8C7F' />
                </LinearGradient>
              </Defs>

              <Rect width='64' height='64' rx='16' fill='url(#studyflowBg)' />

              <Path d='M8 24 32 12 56 24 32 36 8 24Z' fill='#FFFFFF' />

              <Path
                d='M18 30v12c8 8 20 8 28 0V30L32 41 18 30Z'
                fill='#FFFFFF'
              />

              <Path
                d='M54 25v15'
                stroke='#FFFFFF'
                strokeWidth='3'
                strokeLinecap='round'
              />
            </Svg>
          </Animated.View>

          <Text style={[styles.title, { color: primaryText }]}>StudyFlow</Text>

          <Text style={[styles.subtitle, { color: secondaryText }]}>
            Smart Study Planner
          </Text>

          {/* Animated Loader */}
          <View style={styles.loader}>
            {dotAnims.map((animation, index) => (
              <Animated.View
                key={index}
                style={[
                  styles.dot,
                  {
                    backgroundColor: index === 1 ? '#D67B65' : '#2C8C7F',
                    opacity: animation,
                    transform: [
                      {
                        translateY: animation.interpolate({
                          inputRange: [0.55, 1],
                          outputRange: [0, -6]
                        })
                      }
                    ]
                  }
                ]}
              />
            ))}
          </View>

          <Text style={[styles.message, { color: secondaryText }]}>
            Preparing your workspace...
          </Text>
        </View>
      </Animated.View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },

  content: {
    alignItems: 'center',
    justifyContent: 'center'
  },

  logoContainer: {
    width: 88,
    height: 88,
    borderRadius: 25,
    overflow: 'hidden',
    marginBottom: 22,
    elevation: 8,
    shadowColor: '#2C8C7F',
    shadowOffset: {
      width: 0,
      height: 10
    },
    shadowOpacity: 0.18,
    shadowRadius: 15
  },

  title: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8
  },

  subtitle: {
    marginTop: 7,
    marginBottom: 30,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.3
  },

  loader: {
    height: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 50
  },

  message: {
    marginTop: 15,
    fontSize: 12,
    letterSpacing: 0.2
  }
})
