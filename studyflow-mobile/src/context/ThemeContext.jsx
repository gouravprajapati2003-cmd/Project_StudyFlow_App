import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useColorScheme } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

const ThemeContext = createContext(null)

const THEME_STORAGE_KEY = '@studyflow_theme_mode'

export function ThemeProvider ({ children }) {
  const systemScheme = useColorScheme()

  const [mode, setMode] = useState('system')
  const [isThemeLoaded, setIsThemeLoaded] = useState(false)

  // Load saved theme
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY)

        if (
          savedTheme === 'light' ||
          savedTheme === 'dark' ||
          savedTheme === 'system'
        ) {
          setMode(savedTheme)
        }
      } catch (error) {
        console.log('Theme loading error:', error)
      } finally {
        setIsThemeLoaded(true)
      }
    }

    loadTheme()
  }, [])

  // Save theme whenever it changes
  useEffect(() => {
    if (!isThemeLoaded) return

    const saveTheme = async () => {
      try {
        await AsyncStorage.setItem(THEME_STORAGE_KEY, mode)
      } catch (error) {
        console.log('Theme saving error:', error)
      }
    }

    saveTheme()
  }, [mode, isThemeLoaded])

  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark'

  const colors = useMemo(
    () => ({
      background: isDark ? '#171311' : '#FFF9F6',
      card: isDark ? '#261F1C' : '#FFFFFF',
      text: isDark ? '#F7EFEB' : '#302521',

      muted: isDark ? '#B9AAA4' : '#81736D',
      secondary: isDark ? '#B9AAA4' : '#81736D',

      border: isDark ? '#40332E' : '#F0E2DB',
      soft: isDark ? '#342824' : '#FFF0EA',

      input: isDark ? '#302723' : '#FFFDFC',

      coral: '#E97860',
      teal: '#168F83'
    }),
    [isDark]
  )

  const setTheme = newMode => {
    if (['light', 'dark', 'system'].includes(newMode)) {
      setMode(newMode)
    }
  }

  const toggleTheme = () => {
    setMode(currentMode => {
      const currentlyDark =
        currentMode === 'system'
          ? systemScheme === 'dark'
          : currentMode === 'dark'

      return currentlyDark ? 'light' : 'dark'
    })
  }

  const value = {
    mode,
    isDark,
    colors,
    toggleTheme,
    setTheme,
    isThemeLoaded
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useAppTheme () {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error('useAppTheme must be used inside ThemeProvider')
  }

  return context
}
