import { useState } from 'react'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className='dashboard-layout'>
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='dashboard-content'>
          <div className='dashboard-welcome'>
            <div>
              <span className='dashboard-greeting'>STUDENT DASHBOARD</span>
              <h1>Welcome back! 👋</h1>
              <p>Let's make today productive and achieve your goals.</p>
            </div>
          </div>

          <div className='dashboard-placeholder'>
            <h2>Your learning journey starts here!</h2>
            <p>We're setting up your dashboard. More features coming soon.</p>
          </div>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
