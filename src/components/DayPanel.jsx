import TopicCard, { formatTime } from './TopicCard'

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const today    = new Date()
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1)
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1)

  const isToday     = dateStr === today.toISOString().split('T')[0]
  const isTomorrow  = dateStr === tomorrow.toISOString().split('T')[0]
  const isYesterday = dateStr === yesterday.toISOString().split('T')[0]

  const label = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  if (isToday)     return `Today — ${label}`
  if (isTomorrow)  return `Tomorrow — ${label}`
  if (isYesterday) return `Yesterday — ${label}`
  return label
}

export default function DayPanel({ date, topics, onUpdate, section }) {
  if (!date) {
    return <div className="day-panel-empty">Select a day to see topics</div>
  }

  const dayTopics = topics
    .filter(t => t.scheduledDate === date && (!section || t.section === section))
    .sort((a, b) => a.section.localeCompare(b.section))

  const completedCount = dayTopics.filter(t => t.completed).length
  const totalMins      = dayTopics.reduce((sum, t) => sum + (t.estimatedTime || 30), 0)
  const showSection    = !section

  return (
    <>
      <div className="day-panel-header">
        <h2>{formatDate(date)}</h2>
        {dayTopics.length > 0 && (
          <div className="day-panel-meta">
            <span className="completion-badge">{completedCount} / {dayTopics.length} done</span>
            <span className="time-total">{formatTime(totalMins)}</span>
          </div>
        )}
      </div>

      {dayTopics.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          No topics scheduled for this day.
        </p>
      ) : (
        <div className="topics-list">
          {dayTopics.map(topic => (
            <TopicCard
              key={topic.id}
              topic={topic}
              onUpdate={onUpdate}
              showSection={showSection}
            />
          ))}
        </div>
      )}
    </>
  )
}
