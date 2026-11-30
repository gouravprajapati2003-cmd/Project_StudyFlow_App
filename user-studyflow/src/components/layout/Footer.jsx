import { GraduationCap, ArrowUpRight, Heart } from 'lucide-react'

import { FaInstagram, FaLinkedin, FaGithub } from 'react-icons/fa'

import { FaXTwitter } from 'react-icons/fa6'

const Footer = () => {
  const quickLinks = [
    { name: 'Home', link: '#home' },
    { name: 'Features', link: '#features' },
    { name: 'About Us', link: '#about' },
    { name: 'How It Works', link: '#how-it-works' },
    { name: 'Contact', link: '#contact' }
  ]

  const features = [
    'Smart Timetable',
    'Task Planner',
    'Subject Manager',
    'Progress Analytics',
    'Study Goals'
  ]

  return (
    <footer className='study-footer'>
      <div className='container'>
        <div className='footer-main'>
          <div className='row g-5'>
            {/* BRAND INFORMATION */}
            <div className='col-lg-4 col-md-6'>
              <a href='#home' className='footer-brand'>
                <span className='footer-logo-icon'>
                  <GraduationCap size={28} />
                </span>

                <span>
                  Study<span className='gradient-text'>Flow</span>
                </span>
              </a>

              <p className='footer-description'>
                Your personal learning companion. Organize your studies, manage
                your time and achieve your academic goals with ease.
              </p>

              {/* SOCIAL MEDIA */}
              <div className='footer-socials'>
                <a
                  href='https://instagram.com'
                  target='_blank'
                  rel='noreferrer'
                  aria-label='Instagram'
                  className='social-instagram'
                >
                  <FaInstagram size={21} />
                </a>

                <a
                  href='https://linkedin.com'
                  target='_blank'
                  rel='noreferrer'
                  aria-label='LinkedIn'
                  className='social-linkedin'
                >
                  <FaLinkedin size={21} />
                </a>

                <a
                  href='https://github.com'
                  target='_blank'
                  rel='noreferrer'
                  aria-label='GitHub'
                  className='social-github'
                >
                  <FaGithub size={21} />
                </a>

                <a
                  href='https://x.com'
                  target='_blank'
                  rel='noreferrer'
                  aria-label='X'
                  className='social-x'
                >
                  <FaXTwitter size={19} />
                </a>
              </div>
            </div>

            {/* QUICK LINKS */}
            <div className='col-lg-2 col-md-6'>
              <h5 className='footer-heading'>Quick Links</h5>

              <ul className='footer-links'>
                {quickLinks.map(item => (
                  <li key={item.name}>
                    <a href={item.link}>
                      <ArrowUpRight size={14} />
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* FEATURES */}
            <div className='col-lg-3 col-md-6'>
              <h5 className='footer-heading'>Our Features</h5>

              <ul className='footer-links'>
                {features.map(item => (
                  <li key={item}>
                    <a href='#features'>
                      <ArrowUpRight size={14} />
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* CONTACT */}
            <div className='col-lg-3 col-md-6'>
              <h5 className='footer-heading'>Get In Touch</h5>

              <p className='footer-contact-text'>
                Have questions or suggestions? We'd love to hear from you.
              </p>

              <a href='#contact' className='footer-contact-btn'>
                Contact Us
                <ArrowUpRight size={17} />
              </a>

              <div className='footer-status'>
                <span className='footer-status-dot'></span>
                Made for smarter learning
              </div>
            </div>
          </div>
        </div>

        {/* COPYRIGHT */}
        <div className='footer-bottom'>
          <p>© {new Date().getFullYear()} StudyFlow. All rights reserved.</p>

          <p className='footer-made'>
            Made with <Heart size={15} fill='currentColor' /> for students
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
