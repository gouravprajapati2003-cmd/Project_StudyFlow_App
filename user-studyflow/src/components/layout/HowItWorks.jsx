import { motion } from 'framer-motion'
import { UserPlus, CalendarCheck, TrendingUp, ArrowRight } from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: UserPlus,
    title: 'Create Your Account',
    description:
      'Sign up on StudyFlow and create your personal learning space.',
    color: '#E97860',
    background: 'rgba(233, 120, 96, 0.12)'
  },
  {
    number: '02',
    icon: CalendarCheck,
    title: 'Organize Your Studies',
    description:
      'Add subjects, plan your timetable and manage daily study tasks.',
    color: '#168F83',
    background: 'rgba(22, 143, 131, 0.12)'
  },
  {
    number: '03',
    icon: TrendingUp,
    title: 'Track Your Progress',
    description:
      'Monitor your progress, achieve your goals and keep improving.',
    color: '#D98B55',
    background: 'rgba(217, 139, 85, 0.12)'
  }
]

const HowItWorks = () => {
  return (
    <section className='how-section' id='how-it-works'>
      <div className='container'>
        {/* SECTION HEADING */}
        <motion.div
          className='how-heading text-center'
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className='how-badge'>
            <span></span>
            HOW IT WORKS
          </span>

          <h2>
            Start Your Journey in
            <span className='gradient-text'> 3 Simple Steps</span>
          </h2>

          <p>
            Getting started with StudyFlow is simple. Follow these three steps
            to make your study routine smarter.
          </p>
        </motion.div>

        {/* STEPS */}
        <div className='row g-4 how-steps'>
          {steps.map((step, index) => {
            const Icon = step.icon

            return (
              <div className='col-lg-4 col-md-6' key={step.number}>
                <motion.div
                  className='how-card'
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.2
                  }}
                >
                  <div className='how-card-top'>
                    <span className='how-number'>{step.number}</span>

                    <div
                      className='how-icon'
                      style={{
                        '--step-color': step.color,
                        '--step-background': step.background
                      }}
                    >
                      <Icon size={29} strokeWidth={1.8} />
                    </div>
                  </div>

                  <h4>{step.title}</h4>

                  <p>{step.description}</p>

                  <div className='how-card-footer'>
                    <span>STEP {step.number}</span>
                    <ArrowRight size={18} />
                  </div>
                </motion.div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
