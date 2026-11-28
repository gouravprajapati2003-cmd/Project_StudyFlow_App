import { Routes, Route } from 'react-router-dom'

function Home () {
  return (
    <div className='studyflow-home'>
      <div className='container text-center py-5'>
        <div className='studyflow-logo mb-3'>
          <i className='bi bi-mortarboard-fill'></i>
        </div>

        <h1>StudyFlow</h1>

        <p>Your Personal Study Management Platform</p>

        <div className='mt-4'>
          <span className='badge text-bg-success'>
            Project Setup Successful
          </span>
        </div>
      </div>
    </div>
  )
}

function NotFound () {
  return (
    <div className='container text-center py-5'>
      <h2>404 - Page Not Found</h2>
    </div>
  )
}

function App () {
  return (
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='*' element={<NotFound />} />
    </Routes>
  )
}

export default App
