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
    color: '#6C63FF'
  },
  {
    icon: BookOpen,
    title: 'Subject Manager',
    description:
      'Organize all your subjects and keep your learning structured.',
    color: '#18B6A4'
  },
  {
    icon: ListChecks,
    title: 'Task Planner',
    description: 'Manage assignments, homework and daily study tasks.',
    color: '#FFB547'
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Progress Analytics',
    description: 'Understand your performance and track your improvement.',
    color: '#F0789B'
  },
  {
    icon: Target,
    title: 'Study Goals',
    description: 'Set meaningful goals and stay focused on your targets.',
    color: '#4D9DE0'
  },
  {
    icon: Clock,
    title: 'Time Management',
    description: 'Make better use of your time with smart planning.',
    color: '#9B72CF'
  }
]

const FeaturesSection = () => {
  return (
    <section className='features-section' id='features'>
      <div className='container'>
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
                >
                  <div
                    className='feature-icon'
                    style={{
                      '--feature-color': feature.color
                    }}
                  >
                    <Icon size={27} strokeWidth={1.8} />
                  </div>

                  <h4>{feature.title}</h4>

                  <p>{feature.description}</p>

                  <div className='feature-card-line'></div>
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
