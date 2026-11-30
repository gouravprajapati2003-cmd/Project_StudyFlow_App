import { useTheme } from '../../context/ThemeContext'
import { Sun, Moon, Monitor } from 'lucide-react'

const ThemeSwitcher = () => {
  const { theme, changeTheme } = useTheme()

  const themes = [
    {
      value: 'light',
      label: 'Light',
      icon: Sun
    },
    {
      value: 'dark',
      label: 'Dark',
      icon: Moon
    },
    {
      value: 'system',
      label: 'System',
      icon: Monitor
    }
  ]

  return (
    <div className='theme-switcher'>
      {themes.map(item => {
        const Icon = item.icon

        return (
          <button
            key={item.value}
            type='button'
            className={`theme-option ${theme === item.value ? 'active' : ''}`}
            onClick={() => changeTheme(item.value)}
            aria-label={`${item.label} theme`}
            aria-pressed={theme === item.value}
            title={`${item.label} theme`}
          >
            <Icon size={18} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default ThemeSwitcher
