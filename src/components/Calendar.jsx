import { useState } from 'react'
import { toDateStr } from '../hooks/useApi'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Calendar({ topics, section, selectedDate, onSelectDate }) {
  const [viewDate, setViewDate] = useState(new Date())

  const year  = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const sectionTopics = section
    ? topics.filter(t => t.section === section)
    : topics

  // Group by date
  const byDate = {}
  sectionTopics.forEach(t => {
    if (!byDate[t.scheduledDate]) byDate[t.scheduledDate] = []
    byDate[t.scheduledDate].push(t)
  })

  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth    = new Date(year, month + 1, 0).getDate()
  const today          = toDateStr(new Date())

  const cells = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ]

  function prevMonth() { setViewDate(new Date(year, month - 1)) }
  function nextMonth() { setViewDate(new Date(year, month + 1)) }

  function dateStr(day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }

  return (
    <div className="calendar-container">
      <div className="calendar-nav">
        <button onClick={prevMonth}>&#8249;</button>
        <h3>
          {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h3>
        <button onClick={nextMonth}>&#8250;</button>
      </div>

      <div className="calendar-grid">
        {DAY_NAMES.map(d => (
          <div key={d} className="calendar-dayname">{d}</div>
        ))}
        {cells.map((day, i) => {
          if (!day) return <div key={`e-${i}`} className="calendar-day empty" />
          const ds        = dateStr(day)
          const dayTopics = byDate[ds] || []
          const isToday   = ds === today
          const isSelected = ds === selectedDate

          // Unique sections present on this day
          const sections = [...new Set(dayTopics.map(t => t.section))]

          return (
            <div
              key={day}
              className={`calendar-day${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}`}
              onClick={() => onSelectDate(ds)}
              title={`${dayTopics.length} topic(s)`}
            >
              <span className="day-number">{day}</span>
              {sections.length > 0 && (
                <div className="day-dots">
                  {sections.map(sec => (
                    <span
                      key={sec}
                      className={`day-dot ${sec.toLowerCase()}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="calendar-legend">
        {!section && (
          <>
            <span className="legend-item"><span className="legend-dot" style={{background:'var(--section-dsa)'}} /> DSA</span>
            <span className="legend-item"><span className="legend-dot" style={{background:'var(--section-lld)'}} /> LLD</span>
            <span className="legend-item"><span className="legend-dot" style={{background:'var(--section-hld)'}} /> HLD</span>
          </>
        )}
        <span className="legend-item"><span className="legend-dot" style={{background:'var(--accent-mauve)'}} /> Today</span>
      </div>
    </div>
  )
}
