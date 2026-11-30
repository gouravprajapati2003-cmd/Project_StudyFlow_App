import { GraduationCap, ArrowRight } from 'lucide-react'
import ThemeSwitcher from '../common/ThemeSwitcher'

const Navbar = () => {
  const navItems = ['Home', 'Features', 'About', 'Contact']

  return (
    <nav className='navbar navbar-expand-lg study-navbar'>
      <div className='container'>
        {/* Logo */}
        <a className='navbar-brand study-logo' href='/'>
          <span className='logo-icon'>
            <GraduationCap size={27} />
          </span>

          <span>
            Study<span className='gradient-text'>Flow</span>
          </span>
        </a>

        {/* Mobile Toggle */}
        <button
          className='navbar-toggler'
          type='button'
          data-bs-toggle='collapse'
          data-bs-target='#studyNavbar'
          aria-controls='studyNavbar'
          aria-expanded='false'
          aria-label='Toggle navigation'
        >
          <span className='navbar-toggler-icon'></span>
        </button>

        {/* Navigation */}
        <div className='collapse navbar-collapse' id='studyNavbar'>
          <ul className='navbar-nav mx-auto'>
            {navItems.map(item => (
              <li className='nav-item' key={item}>
                <a
                  className='nav-link study-nav-link'
                  href={`#${item.toLowerCase()}`}
                >
                  {item}
                </a>
              </li>
            ))}
          </ul>

          {/* Actions */}
          <div className='navbar-actions'>
            <ThemeSwitcher />

            <a href='/login' className='login-link'>
              Login
            </a>

            <a href='/register' className='get-started-btn'>
              Get Started
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
