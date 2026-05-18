import { useState } from 'react'
import { useApi, toDateStr } from '../hooks/useApi'
import Calendar from '../components/Calendar'
import DayPanel from '../components/DayPanel'

export default function CalendarPage() {
  const { data, loading, updateTopic } = useApi()
  const [selectedDate, setSelectedDate] = useState(toDateStr(new Date()))

  if (loading) return <div className="loading">Loading...</div>

  const { topics } = data
  const total     = topics.length
  const completed = topics.filter(t => t.completed).length
  const pct       = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <>
      <div className="page-header">
        <h2>Calendar</h2>
        <p>All sections — {completed} / {total} completed ({pct}%)</p>
      </div>

      <div className="section-layout">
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
    </>
  )
}
