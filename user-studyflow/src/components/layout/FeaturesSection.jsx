import { motion } from 'framer-motion'
import {
  CalendarDays,
  BookOpen,
  ListChecks,
  ChartNoAxesCombined,
  Target,
  Clock
} from 'lucide-react'

const features = [
  {
    icon: CalendarDays,
    title: 'Smart Timetable',
    description: 'Create and manage your daily study schedule with ease.',
    color: '#E97860',
    background: 'rgba(233, 120, 96, 0.12)'
  },
  {
    icon: BookOpen,
    title: 'Subject Manager',
    description:
      'Organize all your subjects and keep your learning structured.',
    color: '#168F83',
    background: 'rgba(22, 143, 131, 0.12)'
  },
  {
    icon: ListChecks,
    title: 'Task Planner',
    description: 'Manage assignments, homework and daily study tasks.',
    color: '#D98B55',
    background: 'rgba(217, 139, 85, 0.13)'
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Progress Analytics',
    description: 'Understand your performance and track your improvement.',
    color: '#D66D83',
    background: 'rgba(214, 109, 131, 0.12)'
  },
  {
    icon: Target,
    title: 'Study Goals',
    description: 'Set meaningful goals and stay focused on your targets.',
    color: '#168F83',
    background: 'rgba(22, 143, 131, 0.12)'
  },
  {
    icon: Clock,
    title: 'Time Management',
    description: 'Make better use of your time with smart planning.',
    color: '#E97860',
    background: 'rgba(233, 120, 96, 0.12)'
  }
]

// ========================================
// FEATURES SECTION
// PEACH + CORAL + TEAL THEME
// ========================================

const FeaturesSection = () => {
  return (
    <section className='features-section' id='features'>
      <div className='container'>
        {/* SECTION HEADING */}

        <motion.div
          className='features-heading text-center'
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className='features-badge'>
            <span></span>
            POWERFUL FEATURES
          </span>

          <h2>
            Everything You Need to
            <span className='gradient-text'> Study Smarter</span>
          </h2>

          <p>
            One smart platform to organize your studies, manage your time and
            achieve your academic goals.
          </p>
        </motion.div>

        {/* FEATURES GRID */}

        <div className='row g-4 features-grid'>
          {features.map((feature, index) => {
            const Icon = feature.icon

            return (
              <div className='col-lg-4 col-md-6' key={feature.title}>
                <motion.div
                  className='feature-card'
                  initial={{ opacity: 0, y: 35 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.55,
                    delay: index * 0.1
                  }}
                  whileHover={{
                    y: -9,
                    transition: { duration: 0.25 }
                  }}
                >
                  {/* FEATURE ICON */}

                  <div
                    className='feature-icon'
                    style={{
                      '--feature-color': feature.color,
                      '--feature-bg': feature.background
                    }}
                  >
                    <Icon size={27} strokeWidth={1.8} />
                  </div>

                  {/* FEATURE CONTENT */}

                  <h4>{feature.title}</h4>

                  <p>{feature.description}</p>

                  {/* BOTTOM ACCENT */}

                  <div
                    className='feature-card-line'
                    style={{
                      background: `linear-gradient(90deg, ${feature.color}, transparent)`
                    }}
                  ></div>
                </motion.div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default FeaturesSection
