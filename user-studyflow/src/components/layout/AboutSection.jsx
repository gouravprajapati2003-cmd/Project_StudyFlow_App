import { motion } from 'framer-motion'
import {
  CheckCircle2,
  BookOpen,
  Target,
  Clock3,
  GraduationCap,
  ArrowRight
} from 'lucide-react'

const benefits = [
  'Organize your complete study routine',
  'Track tasks and academic progress',
  'Stay focused on your learning goals',
  'Manage your time more effectively'
]

// ========================================
// ABOUT SECTION
// PEACH + CORAL + TEAL THEME
// ========================================

const AboutSection = () => {
  return (
    <section className='about-section' id='about'>
      <div className='container'>
        <div className='row align-items-center g-5'>
          {/* LEFT CONTENT */}

          <motion.div
            className='col-lg-6'
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <span className='about-badge'>
              <GraduationCap size={16} />
              ABOUT STUDYFLOW
            </span>

            <h2 className='about-title'>
              Your Studies.
              <br />
              Your Goals.
              <br />
              <span className='gradient-text'>One Smart Platform.</span>
            </h2>

            <p className='about-description'>
              StudyFlow is designed to make student life more organized and
              productive. Manage your timetable, subjects, daily tasks and study
              goals — all from one simple platform.
            </p>

            {/* BENEFITS */}

            <div className='about-benefits'>
              {benefits.map((benefit, index) => (
                <motion.div
                  className='about-benefit'
                  key={benefit}
                  initial={{ opacity: 0, x: -15 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.12 }}
                >
                  <CheckCircle2 size={19} />
                  <span>{benefit}</span>
                </motion.div>
              ))}
            </div>

            {/* CTA */}

            <a href='/register' className='about-cta'>
              Start Your Journey
              <ArrowRight size={18} />
            </a>
          </motion.div>

          {/* RIGHT DASHBOARD VISUAL */}

          <motion.div
            className='col-lg-6'
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className='about-visual'>
              <div className='about-orbit orbit-one'></div>
              <div className='about-orbit orbit-two'></div>

              {/* DASHBOARD CARD */}

              <div className='about-dashboard'>
                {/* HEADER */}

                <div className='about-dashboard-header'>
                  <div>
                    <span className='dashboard-small-label'>
                      STUDYFLOW OVERVIEW
                    </span>
                    <h4>My Learning Space</h4>
                  </div>

                  <div className='dashboard-logo'>
                    <GraduationCap size={21} />
                  </div>
                </div>

                {/* WELCOME CARD */}

                <div className='about-welcome'>
                  <div>
                    <span>Welcome back!</span>
                    <h3>Keep Learning ✨</h3>
                  </div>

                  <div className='welcome-icon'>
                    <BookOpen size={25} />
                  </div>
                </div>

                {/* STATISTICS */}

                <div className='about-stats'>
                  <div className='about-stat-card'>
                    <div className='stat-icon coral'>
                      <BookOpen size={19} />
                    </div>

                    <span>Subjects</span>
                    <strong>06</strong>
                  </div>

                  <div className='about-stat-card'>
                    <div className='stat-icon teal'>
                      <Target size={19} />
                    </div>

                    <span>Goals</span>
                    <strong>04</strong>
                  </div>
                </div>

                {/* PROGRESS */}

                <div className='about-progress'>
                  <div className='progress-heading'>
                    <span>Weekly Progress</span>
                    <strong>78%</strong>
                  </div>

                  <div className='progress-track'>
                    <div className='progress-fill'></div>
                  </div>

                  <div className='progress-footer'>
                    <span>Keep it up!</span>
                    <span>This week</span>
                  </div>
                </div>

                {/* NEXT TASK */}

                <div className='about-next-task'>
                  <div className='next-task-icon'>
                    <Clock3 size={20} />
                  </div>

                  <div>
                    <span>UP NEXT</span>
                    <strong>Complete Study Session</strong>
                  </div>

                  <CheckCircle2 size={19} />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default AboutSection
