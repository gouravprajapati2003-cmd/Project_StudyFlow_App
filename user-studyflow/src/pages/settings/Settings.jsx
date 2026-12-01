import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles,
  Sun,
  Moon,
  Monitor,
  Palette,
  Check,
  SlidersHorizontal,
  ShieldCheck,
  Eye,
  ArrowRight
} from 'lucide-react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'
import { useTheme } from '../../context/ThemeContext'
import '../../styles/Settings.css'

const THEME_OPTIONS = [
  {
    id: 'light',
    title: 'Light',
    description: 'A bright and comfortable workspace',
    icon: Sun
  },
  {
    id: 'dark',
    title: 'Dark',
    description: 'Easy on the eyes in low light',
    icon: Moon
  },
  {
    id: 'system',
    title: 'System',
    description: 'Follow your device appearance',
    icon: Monitor
  }
]

const Settings = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { theme, activeTheme, changeTheme } = useTheme()
  const [savedMessage, setSavedMessage] = useState('')

  const handleThemeChange = selectedTheme => {
    changeTheme(selectedTheme)
    setSavedMessage(
      selectedTheme === 'system'
        ? 'Theme will follow your device settings.'
        : `${
            selectedTheme === 'dark' ? 'Dark' : 'Light'
          } theme applied successfully.`
    )
    window.clearTimeout(window.__studyFlowThemeMessageTimer)
    window.__studyFlowThemeMessageTimer = window.setTimeout(
      () => setSavedMessage(''),
      2600
    )
  }

  return (
    <div
      className={`dashboard-layout settings-layout ${
        activeTheme === 'dark' ? 'theme-dark' : 'theme-light'
      }`}
      data-theme={activeTheme}
    >
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <main className='dashboard-main settings-main'>
        <DashboardNavbar
          setSidebarOpen={setSidebarOpen}
          studentName={localStorage.getItem('userName') || 'Student'}
        />

        <div className='dashboard-content settings-page'>
          <motion.header
            className='settings-heading'
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div>
              <span className='settings-eyebrow'>
                <Sparkles size={15} /> MAKE STUDYFLOW YOURS
              </span>
              <h1>Settings</h1>
              <p>Personalize your StudyFlow experience and workspace.</p>
            </div>
            <div className='settings-heading-icon'>
              <SlidersHorizontal size={25} />
            </div>
          </motion.header>

          {savedMessage && (
            <motion.div
              className='settings-toast'
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <span>
                <Check size={16} />
              </span>
              {savedMessage}
            </motion.div>
          )}

          <motion.section
            className='settings-section-card'
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
          >
            <div className='settings-section-heading'>
              <div className='settings-section-icon coral'>
                <Palette size={21} />
              </div>
              <div>
                <span>APPEARANCE</span>
                <h2>Choose your theme</h2>
                <p>
                  Select the look that feels most comfortable for your study
                  sessions.
                </p>
              </div>
            </div>

            <div className='settings-theme-grid'>
              {THEME_OPTIONS.map((option, index) => {
                const Icon = option.icon
                const selected = theme === option.id

                return (
                  <motion.button
                    type='button'
                    key={option.id}
                    className={`settings-theme-option ${
                      selected ? 'selected' : ''
                    }`}
                    onClick={() => handleThemeChange(option.id)}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.12 + index * 0.07 }}
                    aria-pressed={selected}
                  >
                    <div className={`settings-theme-preview ${option.id}`}>
                      <div className='preview-topbar'>
                        <i />
                        <i />
                        <i />
                      </div>
                      <div className='preview-content'>
                        <div className='preview-sidebar' />
                        <div className='preview-panels'>
                          <div />
                          <div />
                          <div />
                        </div>
                      </div>
                    </div>

                    <div className='settings-theme-option-footer'>
                      <div className='settings-theme-option-icon'>
                        <Icon size={19} />
                      </div>
                      <div className='settings-theme-option-copy'>
                        <strong>{option.title}</strong>
                        <small>{option.description}</small>
                      </div>
                      <span className='settings-theme-check'>
                        {selected && <Check size={15} />}
                      </span>
                    </div>
                  </motion.button>
                )
              })}
            </div>

            <div className='settings-current-theme'>
              <div className='settings-current-theme-icon'>
                <Eye size={18} />
              </div>
              <div>
                <strong>
                  Currently active:{' '}
                  {activeTheme === 'dark' ? 'Dark mode' : 'Light mode'}
                </strong>
                <p>
                  {theme === 'system'
                    ? 'StudyFlow is matching your device appearance.'
                    : 'Your preference is saved automatically and applies across supported pages.'}
                </p>
              </div>
              <span className='settings-live-pill'>
                <i /> Live
              </span>
            </div>
          </motion.section>

          <motion.section
            className='settings-section-card settings-info-card'
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
          >
            <div className='settings-section-heading'>
              <div className='settings-section-icon teal'>
                <ShieldCheck size={21} />
              </div>
              <div>
                <span>YOUR EXPERIENCE</span>
                <h2>Consistent across StudyFlow</h2>
                <p>
                  Your appearance preference is shared by pages that use the
                  StudyFlow theme system.
                </p>
              </div>
            </div>

            <div className='settings-info-row'>
              <div className='settings-info-symbol'>
                <Check size={17} />
              </div>
              <div>
                <strong>Automatic saving</strong>
                <p>
                  No save button needed. Your theme is applied as soon as you
                  select it.
                </p>
              </div>
              <ArrowRight size={17} className='settings-info-arrow' />
            </div>
            <div className='settings-info-row'>
              <div className='settings-info-symbol'>
                <Check size={17} />
              </div>
              <div>
                <strong>Comfortable color palette</strong>
                <p>
                  StudyFlow keeps its coral, teal and soft neutral colors in
                  both modes.
                </p>
              </div>
              <ArrowRight size={17} className='settings-info-arrow' />
            </div>
          </motion.section>

          <motion.footer
            className='settings-footer-note'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Sparkles size={15} />
            <span>
              Small changes can make your study space feel just right.
            </span>
          </motion.footer>
        </div>
      </main>
    </div>
  )
}

export default Settings
