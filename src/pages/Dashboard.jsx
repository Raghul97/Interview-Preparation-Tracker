import { useState } from 'react'
import { useApi, computeStreak, toDateStr } from '../hooks/useApi'
import Calendar from '../components/Calendar'
import DayPanel from '../components/DayPanel'

function ProgressBar({ section, topics }) {
  const total     = topics.filter(t => t.section === section).length
  const completed = topics.filter(t => t.section === section && t.completed).length
  const pct       = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <div className="progress-row">
      <span className="progress-label">{section}</span>
      <div className="progress-bar-wrap">
        <div
          className={`progress-bar-fill ${section.toLowerCase()}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="progress-pct">{pct}%</span>
    </div>
  )
}

export default function Dashboard() {
  const { data, loading, updateTopic } = useApi()
  const [selectedDate, setSelectedDate] = useState(toDateStr(new Date()))

  if (loading) return <div className="loading">Loading...</div>

  const { topics } = data
  const today       = toDateStr(new Date())
  const todayTopics = topics.filter(t => t.scheduledDate === today)
  const totalDone   = topics.filter(t => t.completed).length
  const totalPct    = Math.round((totalDone / topics.length) * 100)
  const streak      = computeStreak(topics)
  const todayDone   = todayTopics.filter(t => t.completed).length

  return (
    <div className="dashboard-layout">
      <div className="dashboard-top">
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-label">Total Progress</div>
            <div className="stat-value">{totalPct}%</div>
            <div className="stat-sub">{totalDone} / {topics.length} topics</div>
          </div>
          <div className="stat-card today">
            <div className="stat-label">Today</div>
            <div className="stat-value">{todayDone}/{todayTopics.length}</div>
            <div className="stat-sub">topics completed</div>
          </div>
          <div className="stat-card streak">
            <div className="stat-label">Streak</div>
            <div className="stat-value">{streak}</div>
            <div className="stat-sub">days in a row</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Remaining</div>
            <div className="stat-value">{topics.length - totalDone}</div>
            <div className="stat-sub">topics left</div>
          </div>
        </div>

        <div className="section-progress">
          <h3>Progress by Section</h3>
          <ProgressBar section="DSA" topics={topics} />
          <ProgressBar section="LLD" topics={topics} />
          <ProgressBar section="HLD" topics={topics} />
        </div>

        <div className="divider" />
        <div className="today-bar-strip">
          <div className="today-bar-label">
            <span>Today's Coverage</span>
            <span className="today-count">{todayDone} / {todayTopics.length}</span>
          </div>
          <div className="today-progress-bar-wrap">
            <div
              className="today-progress-bar-fill"
              style={{ width: `${todayTopics.length === 0 ? 0 : Math.round((todayDone / todayTopics.length) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="dashboard-bottom">
        <div className="calendar-card">
        <div className="calendar-panel">
          <Calendar
            topics={topics}
            section={null}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
        </div>
        <div className="day-panel">
          <DayPanel
            date={selectedDate}
            topics={topics}
            onUpdate={updateTopic}
            section={null}
          />
        </div>
        </div>
      </div>
    </div>
  )
}
