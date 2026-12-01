import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  BookOpen,
  Clock3,
  CheckCircle2,
  TrendingUp,
  CalendarClock,
  CircleCheck,
  Play,
  Code2,
  Atom,
  Palette,
  ClipboardList,
  Flag,
  ArrowUpRight
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts'

import DashboardSidebar from '../../components/dashboard/DashboardSidebar'
import DashboardNavbar from '../../components/dashboard/DashboardNavbar'

const weeklyStudyData = [
  { day: 'Mon', hours: 2.5 },
  { day: 'Tue', hours: 3.5 },
  { day: 'Wed', hours: 1.5 },
  { day: 'Thu', hours: 4 },
  { day: 'Fri', hours: 3 },
  { day: 'Sat', hours: 5 },
  { day: 'Sun', hours: 2 }
]

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Current date
  const currentDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  // Greeting based on current time
  const currentHour = new Date().getHours()

  const greeting =
    currentHour < 12
      ? 'Good Morning'
      : currentHour < 17
      ? 'Good Afternoon'
      : 'Good Evening'

  // Student name from localStorage
  const studentName = localStorage.getItem('userName') || 'Student'

  return (
    <div className='dashboard-layout'>
      <DashboardSidebar
        isOpen={sidebarOpen}
        closeSidebar={() => setSidebarOpen(false)}
      />

      <div className='dashboard-main'>
        <DashboardNavbar openSidebar={() => setSidebarOpen(true)} />

        <main className='dashboard-content'>
          {/* WELCOME SECTION */}
          <motion.section
            className='dashboard-welcome'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div>
              <span className='dashboard-greeting'>STUDENT DASHBOARD</span>

              <h1>
                {greeting}, {studentName}! 👋
              </h1>

              <p>Let's make today productive and achieve your goals.</p>

              <div className='dashboard-date'>
                <CalendarDays size={16} />
                <span>{currentDate}</span>
              </div>
            </div>
          </motion.section>

          {/* STATISTICS SECTION */}
          <motion.section
            className='dashboard-stats-section'
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className='dashboard-section-heading'>
              <div>
                <span>YOUR PERFORMANCE</span>
                <h2>Learning Overview</h2>
              </div>
            </div>

            <div className='dashboard-stats-grid'>
              {/* TOTAL SUBJECTS */}
              <motion.div
                className='dashboard-stat-card stat-coral'
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
              >
                <div className='dashboard-stat-top'>
                  <div className='dashboard-stat-icon'>
                    <BookOpen size={21} />
                  </div>
                  <span className='dashboard-stat-tag'>Subjects</span>
                </div>

                <h3>06</h3>
                <p>Total Subjects</p>

                <div className='dashboard-stat-footer'>
                  <span>Keep learning every day</span>
                </div>
              </motion.div>

              {/* STUDY HOURS */}
              <motion.div
                className='dashboard-stat-card stat-teal'
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
              >
                <div className='dashboard-stat-top'>
                  <div className='dashboard-stat-icon'>
                    <Clock3 size={21} />
                  </div>
                  <span className='dashboard-stat-tag'>Time</span>
                </div>

                <h3>
                  24 <small>hrs</small>
                </h3>
                <p>Total Study Hours</p>

                <div className='dashboard-stat-footer'>
                  <span>Build your consistency</span>
                </div>
              </motion.div>

              {/* COMPLETED TASKS */}
              <motion.div
                className='dashboard-stat-card stat-peach'
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
              >
                <div className='dashboard-stat-top'>
                  <div className='dashboard-stat-icon'>
                    <CheckCircle2 size={21} />
                  </div>
                  <span className='dashboard-stat-tag'>Tasks</span>
                </div>

                <h3>18</h3>
                <p>Completed Tasks</p>

                <div className='dashboard-stat-footer'>
                  <span>Great progress so far!</span>
                </div>
              </motion.div>

              {/* PRODUCTIVITY */}
              <motion.div
                className='dashboard-stat-card stat-pink'
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
              >
                <div className='dashboard-stat-top'>
                  <div className='dashboard-stat-icon'>
                    <TrendingUp size={21} />
                  </div>
                  <span className='dashboard-stat-tag'>Growth</span>
                </div>

                <h3>
                  85<small>%</small>
                </h3>
                <p>Productivity Score</p>

                <div className='dashboard-stat-footer'>
                  <span>Stay focused and improve</span>
                </div>
              </motion.div>
            </div>
          </motion.section>
          {/* TODAY'S SCHEDULE */}
          <motion.section
            className='dashboard-schedule-section'
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
          >
            <div className='dashboard-section-heading'>
              <div>
                <span>YOUR DAILY PLAN</span>
                <h2>Today's Schedule</h2>
              </div>

              <div className='schedule-count'>
                <CalendarClock size={16} />
                <span>3 Sessions</span>
              </div>
            </div>

            <div className='dashboard-schedule-list'>
              {/* SESSION 1 */}
              <motion.div
                className='schedule-card schedule-completed'
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <div className='schedule-time'>
                  <strong>09:00</strong>
                  <span>10:00 AM</span>
                </div>

                <div className='schedule-timeline'>
                  <div className='schedule-timeline-dot'>
                    <CircleCheck size={17} />
                  </div>
                  <div className='schedule-timeline-line' />
                </div>

                <div className='schedule-details'>
                  <div className='schedule-subject-icon coral-icon'>
                    <Code2 size={21} />
                  </div>

                  <div className='schedule-info'>
                    <h3>JavaScript</h3>
                    <p>JavaScript Fundamentals & ES6</p>

                    <div className='schedule-meta'>
                      <span>
                        <Clock3 size={13} /> 1 Hour
                      </span>
                      <span className='schedule-status completed-status'>
                        Completed
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* SESSION 2 */}
              <motion.div
                className='schedule-card schedule-current'
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <div className='schedule-time'>
                  <strong>11:00</strong>
                  <span>12:30 PM</span>
                </div>

                <div className='schedule-timeline'>
                  <div className='schedule-timeline-dot'>
                    <Play size={15} fill='currentColor' />
                  </div>
                  <div className='schedule-timeline-line' />
                </div>

                <div className='schedule-details'>
                  <div className='schedule-subject-icon teal-icon'>
                    <Atom size={21} />
                  </div>

                  <div className='schedule-info'>
                    <h3>Data Structures</h3>
                    <p>Arrays, Linked Lists & Operations</p>

                    <div className='schedule-meta'>
                      <span>
                        <Clock3 size={13} /> 1.5 Hours
                      </span>
                      <span className='schedule-status current-status'>
                        In Progress
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* SESSION 3 */}
              <motion.div
                className='schedule-card schedule-upcoming'
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <div className='schedule-time'>
                  <strong>04:00</strong>
                  <span>05:00 PM</span>
                </div>

                <div className='schedule-timeline'>
                  <div className='schedule-timeline-dot'>
                    <Palette size={15} />
                  </div>
                </div>

                <div className='schedule-details'>
                  <div className='schedule-subject-icon peach-icon'>
                    <BookOpen size={21} />
                  </div>

                  <div className='schedule-info'>
                    <h3>Database Management</h3>
                    <p>MongoDB Queries & Aggregation</p>

                    <div className='schedule-meta'>
                      <span>
                        <Clock3 size={13} /> 1 Hour
                      </span>
                      <span className='schedule-status upcoming-status'>
                        Upcoming
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.section>
          {/* UPCOMING TASKS */}
          <motion.section
            className='dashboard-tasks-section'
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.55 }}
          >
            <div className='dashboard-section-heading'>
              <div>
                <span>STAY ORGANIZED</span>
                <h2>Upcoming Tasks</h2>
              </div>

              <div className='tasks-total'>
                <ClipboardList size={16} />
                <span>3 Pending</span>
              </div>
            </div>

            <div className='dashboard-tasks-grid'>
              {/* TASK 1 */}
              <motion.div
                className='dashboard-task-card task-high'
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <div className='task-card-top'>
                  <div className='task-icon task-icon-coral'>
                    <BookOpen size={20} />
                  </div>

                  <span className='task-priority priority-high'>
                    <Flag size={12} /> High Priority
                  </span>
                </div>

                <h3>Complete JavaScript Assignment</h3>

                <p>Complete ES6 concepts and practice array methods.</p>

                <div className='task-card-footer'>
                  <div>
                    <Clock3 size={14} />
                    <span>Due: 3 December</span>
                  </div>

                  <ArrowUpRight size={18} />
                </div>
              </motion.div>

              {/* TASK 2 */}
              <motion.div
                className='dashboard-task-card task-medium'
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <div className='task-card-top'>
                  <div className='task-icon task-icon-teal'>
                    <Code2 size={20} />
                  </div>

                  <span className='task-priority priority-medium'>
                    <Flag size={12} /> Medium Priority
                  </span>
                </div>

                <h3>Practice DSA Problems</h3>

                <p>Solve five array and linked list problems.</p>

                <div className='task-card-footer'>
                  <div>
                    <Clock3 size={14} />
                    <span>Due: 5 December</span>
                  </div>

                  <ArrowUpRight size={18} />
                </div>
              </motion.div>

              {/* TASK 3 */}
              <motion.div
                className='dashboard-task-card task-low'
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <div className='task-card-top'>
                  <div className='task-icon task-icon-peach'>
                    <Atom size={20} />
                  </div>

                  <span className='task-priority priority-low'>
                    <Flag size={12} /> Low Priority
                  </span>
                </div>

                <h3>Revise Database Concepts</h3>

                <p>Review MongoDB aggregation and queries.</p>

                <div className='task-card-footer'>
                  <div>
                    <Clock3 size={14} />
                    <span>Due: 7 December</span>
                  </div>

                  <ArrowUpRight size={18} />
                </div>
              </motion.div>
            </div>
          </motion.section>
          {
  /* Weekly Study Analytics */
}
<motion.section
  className='weekly-analytics glass-card'
  initial={{ opacity: 0, y: 25 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.6 }}
>
  <div className='weekly-analytics-header'>
    <div>
      <span className='section-eyebrow'>YOUR PERFORMANCE</span>
      <h2>Weekly Study Analytics</h2>
      <p>Track your learning consistency throughout the week.</p>
    </div>

    <div className='weekly-total'>
      <span>Total Study Time</span>
      <strong>
        {weeklyStudyData.reduce((total, item) => total + item.hours, 0)} hrs
      </strong>
    </div>
  </div>

  <div className='weekly-chart'>
    <ResponsiveContainer width='100%' height='100%'>
      <BarChart
        data={weeklyStudyData}
        margin={{ top: 15, right: 10, left: -15, bottom: 5 }}
      >
        <CartesianGrid
          strokeDasharray='3 3'
          vertical={false}
          stroke='var(--border-color)'
        />

        <XAxis
          dataKey='day'
          axisLine={false}
          tickLine={false}
          tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
        />

        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
          unit='h'
          allowDecimals={false}
        />

        <Tooltip
          cursor={{ fill: 'var(--soft-bg)', opacity: 0.5 }}
          contentStyle={{
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            color: 'var(--text-color)'
          }}
          formatter={value => [`${value} hours`, 'Study Time']}
        />

        <Bar
          dataKey='hours'
          fill='#E97860'
          radius={[8, 8, 0, 0]}
          maxBarSize={42}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>

  <div className='weekly-insight'>
    <div className='weekly-insight-icon'>
      <TrendingUp size={20} />
    </div>

    <div>
      <strong>
        Most Productive Day:{' '}
        {
          weeklyStudyData.reduce((best, day) =>
            day.hours > best.hours ? day : best
          ).day
        }
      </strong>
      <p>
        You studied for {Math.max(...weeklyStudyData.map(item => item.hours))}{' '}
        hours on your most productive day.
      </p>
    </div>
  </div>
</motion.section>

        </main>
      </div>
    </div>
  )
}

export default Dashboard
