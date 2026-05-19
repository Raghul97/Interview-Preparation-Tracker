import { useState } from 'react'
import { useApi, computeStreak, toDateStr, addDaysToStr } from '../hooks/useApi'
import { formatTime } from '../components/TopicCard'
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

function fmtDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function daysBetween(d1, d2) {
  return Math.round(
    (new Date(d2 + 'T00:00:00') - new Date(d1 + 'T00:00:00')) / 86400000
  )
}

const TIME_OPTIONS = [60, 90, 120, 150, 180, 210, 240]

function fmtMins(m) {
  if (m < 60)  return `${m}m`
  if (m % 60 === 0) return `${m / 60}h`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

function OnboardingScreen({ onSave }) {
  const today    = toDateStr(new Date())
  const [date,    setDate]    = useState(today)
  const [maxMins, setMaxMins] = useState(150)
  const [saving,  setSaving]  = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!date) return
    setSaving(true)
    await onSave(date, maxMins)
  }

  return (
    <div className="onboarding-wrap">
      <div className="onboarding-card">
        <div className="onboarding-logo">Let's Level Up</div>
        <h2 className="onboarding-heading">Set up your plan</h2>
        <p className="onboarding-note">
          Configure once — start date and daily study budget define the entire schedule.
        </p>
        <form className="onboarding-form" onSubmit={handleSubmit}>
          <div className="onboarding-field">
            <label className="onboarding-field-label">Start date</label>
            <input
              type="date"
              className="plan-date-input onboarding-date"
              value={date}
              min={today}
              onChange={e => setDate(e.target.value)}
              disabled={saving}
            />
          </div>
          <div className="onboarding-field">
            <label className="onboarding-field-label">
              Max daily study time
              <span className="onboarding-field-value">{fmtMins(maxMins)}</span>
            </label>
            <div className="onboarding-time-chips">
              {TIME_OPTIONS.map(m => (
                <button
                  key={m}
                  type="button"
                  className={`onboarding-time-chip${maxMins === m ? ' active' : ''}`}
                  onClick={() => setMaxMins(m)}
                  disabled={saving}
                >
                  {fmtMins(m)}
                </button>
              ))}
            </div>
            <p className="onboarding-time-note">±15 min per section per day</p>
          </div>
          <button type="submit" className="onboarding-btn" disabled={saving || !date}>
            {saving ? 'Setting up your plan...' : 'Start Prep'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data, loading, updateTopic, shiftTopics, moveTodayPending, replanFromTomorrow, planStart, maxDailyMins, savePlanStart } = useApi()
  const [selectedDate, setSelectedDate] = useState(toDateStr(new Date()))
  const [moveOpen, setMoveOpen]       = useState(false)
  const [moveCascade, setMoveCascade] = useState(true)
  const [moving, setMoving]           = useState(false)

  if (loading || !data) return <div className="loading">Loading...</div>
  if (planStart === null) return <OnboardingScreen onSave={savePlanStart} />

  const { topics } = data
  const today       = toDateStr(new Date())
  const todayTopics = topics.filter(t => t.scheduledDate === today)
  const totalDone   = topics.filter(t => t.completed).length
  const totalPct    = topics.length === 0 ? 0 : Math.round((totalDone / topics.length) * 100)
  const streak      = computeStreak(topics)
  const todayDone   = todayTopics.filter(t => t.completed).length
  const todayMins   = todayTopics.reduce((sum, t) => sum + (t.estimatedTime || 30), 0)
  const doneMins    = todayTopics.filter(t => t.completed).reduce((sum, t) => sum + (t.estimatedTime || 30), 0)

  // Plan timeline
  const planEnd      = topics.length > 0
    ? topics.reduce((max, t) => t.scheduledDate > max ? t.scheduledDate : max, topics[0].scheduledDate)
    : today
  const totalDays    = Math.max(1, daysBetween(planStart, planEnd))
  const elapsedDays  = Math.max(0, Math.min(totalDays, daysBetween(planStart, today)))
  const timelinePct  = Math.round((elapsedDays / totalDays) * 100)
  const daysLeft     = Math.max(0, daysBetween(today, planEnd))
  const currentDay   = Math.min(elapsedDays + 1, totalDays)
  const todayPending = todayTopics.filter(t => !t.completed).length

  async function handleMoveConfirm() {
    setMoving(true)
    setMoveOpen(false)
    if (moveCascade) {
      await replanFromTomorrow()      // full re-plan from tomorrow using bin-pack logic
    } else {
      await moveTodayPending(addDaysToStr(today, 1))   // move today's pending only
    }
    setMoving(false)
  }

  return (
    <div className="dashboard-layout">
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Your prep at a glance</p>
      </div>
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

        <div className="progress-plan-card">
          <div className="progress-plan-left">
            <h3>Progress by Section</h3>
            <ProgressBar section="DSA" topics={topics} />
            <ProgressBar section="LLD" topics={topics} />
            <ProgressBar section="HLD" topics={topics} />
          </div>

          <div className="progress-plan-divider" />

          <div className="progress-plan-right">
            <div className="plan-card-header-row">
              <h3>Your Plan</h3>
              <span className="plan-daily-budget">{fmtMins(maxDailyMins)} / day</span>
            </div>
            <div className="plan-card-dates">
              <div className="plan-card-date">
                <span className="plan-card-date-label">Started</span>
                <span className="plan-card-date-value">{fmtDate(planStart)}</span>
              </div>
              <div className="plan-card-center">
                <span className="plan-day-counter">Day {currentDay} of {totalDays}</span>
                <span className="plan-days-left">{daysLeft} days remaining</span>
              </div>
              <div className="plan-card-date plan-card-date--end">
                <span className="plan-card-date-label">Ends</span>
                <span className="plan-card-date-value">{fmtDate(planEnd)}</span>
              </div>
            </div>
            <div className="plan-timeline-wrap">
              <div className="plan-timeline-fill" style={{ width: `${timelinePct}%` }} />
              <div className="plan-timeline-marker" style={{ left: `${timelinePct}%` }} />
            </div>
          </div>
        </div>

        <div className="today-bar-strip">
          <div className="today-bar-label">
            <span>Today's Plan</span>
            <div className="today-bar-right">
              <span className="today-count">{todayDone} / {todayTopics.length} topics</span>
              <span className="today-time">{formatTime(doneMins)} / {formatTime(todayMins)}</span>
            </div>
          </div>
          <div className="today-progress-bar-wrap">
            <div
              className="today-progress-bar-fill"
              style={{ width: `${todayTopics.length === 0 ? 0 : Math.round((todayDone / todayTopics.length) * 100)}%` }}
            />
          </div>
          <div className="today-bar-action">
            {moveOpen ? (
              <div className="move-tasks-form">
                <label className="move-cascade-label">
                  <input
                    type="checkbox"
                    className="move-cascade-checkbox"
                    checked={moveCascade}
                    onChange={e => setMoveCascade(e.target.checked)}
                  />
                  Shift the rest of the plan forward by 1 day too
                </label>
                <div className="move-tasks-actions">
                  <button className="postpone-do-btn" onClick={handleMoveConfirm}>
                    Confirm
                  </button>
                  <button className="postpone-cancel-btn" onClick={() => setMoveOpen(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="postpone-hint-row">
                <span className="postpone-hint">Can't finish today's tasks?</span>
                <button className="postpone-btn" onClick={() => setMoveOpen(true)} disabled={moving}>
                  {moving ? 'Updating...' : 'Move them to tomorrow'}
                </button>
              </div>
            )}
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
