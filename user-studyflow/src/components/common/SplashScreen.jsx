import '../../styles/SplashScreen.css'

const SplashScreen = () => {
  return (
    <div className='studyflow-splash' role='status' aria-live='polite'>
      <div className='studyflow-splash-content'>
        <div className='studyflow-splash-logo'>
          <img src='/studyflow-favicon.svg' alt='StudyFlow' />
        </div>

        <h1>StudyFlow</h1>

        <p className='studyflow-splash-subtitle'>Smart Study Planner</p>

        <div className='studyflow-splash-loader'>
          <span />
          <span />
          <span />
        </div>

        <p className='studyflow-splash-message'>Preparing your workspace...</p>
      </div>
    </div>
  )
}

export default SplashScreen
