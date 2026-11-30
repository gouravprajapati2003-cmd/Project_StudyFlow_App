import { motion } from 'framer-motion'
import { Star, Quote } from 'lucide-react'

const testimonials = [
  {
    name: 'Aarav Sharma',
    role: 'College Student',
    initials: 'AS',
    color: '#E97860',
    background: 'rgba(233, 120, 96, 0.13)',
    review:
      'StudyFlow makes it much easier to organize my daily study routine. I can manage my subjects and tasks in one place.'
  },
  {
    name: 'Priya Verma',
    role: 'University Student',
    initials: 'PV',
    color: '#168F83',
    background: 'rgba(22, 143, 131, 0.13)',
    review:
      'I love how simple the platform is. Planning my timetable and tracking my goals has become much more organized.'
  },
  {
    name: 'Rahul Singh',
    role: 'Engineering Student',
    initials: 'RS',
    color: '#D98B55',
    background: 'rgba(217, 139, 85, 0.13)',
    review:
      'The task planner and progress tracking features help me stay focused and keep track of my study activities.'
  }
]

const TestimonialsSection = () => {
  return (
    <section className='testimonials-section' id='testimonials'>
      <div className='container'>
        {/* SECTION HEADING */}
        <motion.div
          className='testimonials-heading text-center'
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className='testimonials-badge'>
            <span></span>
            STUDENT FEEDBACK
          </span>

          <h2>
            What Students Say About
            <span className='gradient-text'> StudyFlow</span>
          </h2>

          <p>
            A simple platform designed to make every study session more
            organized and productive.
          </p>
        </motion.div>

        {/* TESTIMONIAL CARDS */}
        <div className='row g-4'>
          {testimonials.map((item, index) => (
            <div className='col-lg-4 col-md-6' key={item.initials}>
              <motion.div
                className='testimonial-card'
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15
                }}
              >
                <div className='testimonial-top'>
                  <div className='testimonial-quote'>
                    <Quote size={25} />
                  </div>

                  <div className='testimonial-stars'>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star key={star} size={16} fill='currentColor' />
                    ))}
                  </div>
                </div>

                <p className='testimonial-review'>"{item.review}"</p>

                <div className='testimonial-user'>
                  <div
                    className='testimonial-avatar'
                    style={{
                      '--avatar-color': item.color,
                      '--avatar-background': item.background
                    }}
                  >
                    {item.initials}
                  </div>

                  <div>
                    <h5>{item.name}</h5>
                    <span>{item.role}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          ))}
        </div>

        <p className='testimonial-demo-note'>
          Demo testimonials — replace with genuine student feedback when
          available.
        </p>
      </div>
    </section>
  )
}

export default TestimonialsSection
