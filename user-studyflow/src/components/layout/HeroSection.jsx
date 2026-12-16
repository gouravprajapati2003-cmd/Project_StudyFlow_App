import { motion } from 'framer-motion'
import { ArrowRight, Download, Sparkles } from 'lucide-react'

const APK_URL =
  'https://github.com/gouravprajapati2003-cmd/Project_StudyFlow_App/releases/download/v1.0.0/StudyFlow.apk'

const HeroSection = () => {
  return (
    <section className='hero-section' id='home'>
      <div className='hero-content'>
        <motion.div
          className='hero-badge'
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Sparkles size={16} />
          <span>Your Smart Study Companion</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          Make Your Study
          <br />
          <span>Smarter with StudyFlow</span>
        </motion.h1>

        <motion.p
          className='hero-description'
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
        >
          Plan your schedule, manage subjects, track tasks and monitor your
          progress — all in one place. Stay organized, stay focused and achieve
          your academic goals with StudyFlow.
        </motion.p>

        <motion.div
          className='hero-actions'
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
        >
          <motion.a
            href={APK_URL}
            className='hero-download-btn'
            target='_blank'
            rel='noopener noreferrer'
            whileHover={{ scale: 1.06, y: -4 }}
            whileTap={{ scale: 0.96 }}
          >
            <Download size={19} />
            Download Android App
          </motion.a>

          <motion.a
            href='/register'
            className='hero-register-btn'
            whileHover={{ scale: 1.04, y: -3 }}
            whileTap={{ scale: 0.96 }}
          >
            Get Started
            <ArrowRight size={18} />
          </motion.a>
        </motion.div>

        <motion.div
          className='hero-note'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          Free to use · Simple · Designed for students
        </motion.div>
      </div>
    </section>
  )
}

export default HeroSection
