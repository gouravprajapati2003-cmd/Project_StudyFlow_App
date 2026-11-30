import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Mail,
  MessageCircle,
  Clock3,
  Send,
 // MapPin,
  ArrowRight
} from 'lucide-react'

const ContactSection = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })

  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = e => {
    e.preventDefault()

    alert('Thank you for contacting StudyFlow!')

    setFormData({
      name: '',
      email: '',
      subject: '',
      message: ''
    })
  }

  return (
    <section className='contact-section' id='contact'>
      <div className='container'>
        <motion.div
          className='contact-heading text-center'
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className='contact-badge'>
            <span></span>
            GET IN TOUCH
          </span>

          <h2>
            Let's Start a<span className='gradient-text'> Conversation</span>
          </h2>

          <p>
            Have a question or suggestion? We'd love to hear from you. Send us a
            message and let's connect.
          </p>
        </motion.div>

        <div className='row g-4 align-items-stretch'>
          {/* LEFT CONTACT INFORMATION */}
          <motion.div
            className='col-lg-5'
            initial={{ opacity: 0, x: -35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className='contact-info-card'>
              <div>
                <span className='contact-info-label'>CONTACT INFORMATION</span>

                <h3>Let's Talk About Your Ideas</h3>

                <p>
                  We're here to help you make your learning journey simpler,
                  smarter and more organized.
                </p>
              </div>

              <div className='contact-info-list'>
                <div className='contact-info-item'>
                  <div className='contact-info-icon'>
                    <Mail size={21} />
                  </div>
                  <div>
                    <span>Email</span>
                    <strong>support@studyflow.com</strong>
                  </div>
                </div>

                <div className='contact-info-item'>
                  <div className='contact-info-icon'>
                    <MessageCircle size={21} />
                  </div>
                  <div>
                    <span>Support</span>
                    <strong>We're here to help</strong>
                  </div>
                </div>

                <div className='contact-info-item'>
                  <div className='contact-info-icon'>
                    <Clock3 size={21} />
                  </div>
                  <div>
                    <span>Availability</span>
                    <strong>Anytime, online</strong>
                  </div>
                </div>
              </div>

              <div className='contact-decoration'>
                <div className='contact-decoration-circle'>
                  <Send size={35} />
                </div>
                <span>Let's make learning better together.</span>
              </div>
            </div>
          </motion.div>

          {/* RIGHT CONTACT FORM */}
          <motion.div
            className='col-lg-7'
            initial={{ opacity: 0, x: 35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className='contact-form-card'>
              <h3>Send Us a Message</h3>
              <p>Fill in the details below to get in touch with us.</p>

              <form onSubmit={handleSubmit}>
                <div className='row g-3'>
                  <div className='col-md-6'>
                    <label htmlFor='contact-name'>Your Name</label>
                    <input
                      id='contact-name'
                      type='text'
                      name='name'
                      placeholder='Enter your name'
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className='col-md-6'>
                    <label htmlFor='contact-email'>Email Address</label>
                    <input
                      id='contact-email'
                      type='email'
                      name='email'
                      placeholder='Enter your email'
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className='col-12'>
                    <label htmlFor='contact-subject'>Subject</label>
                    <input
                      id='contact-subject'
                      type='text'
                      name='subject'
                      placeholder='What is this about?'
                      value={formData.subject}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className='col-12'>
                    <label htmlFor='contact-message'>Your Message</label>
                    <textarea
                      id='contact-message'
                      name='message'
                      rows='5'
                      placeholder='Write your message here...'
                      value={formData.message}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className='col-12'>
                    <button type='submit' className='contact-submit-btn'>
                      Send Message
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default ContactSection
