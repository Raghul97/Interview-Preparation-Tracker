import { useState, useRef, useEffect } from 'react'
import { addDaysToStr } from '../hooks/useApi'

const CONFIDENCE_LEVELS = ['low', 'medium', 'high']
const TIME_PRESETS      = [15, 30, 45, 60, 90, 120]

export function formatTime(mins) {
  if (!mins) return '—'
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

function ResourceList({ resources, onDelete }) {
  if (!resources.length) return null
  return (
    <ul className="resource-list">
      {resources.map(r => (
        <li key={r.id} className="resource-item">
          <span className="resource-icon">&#8599;</span>
          {r.url ? (
            <a href={r.url} target="_blank" rel="noreferrer" className="resource-link">
              {r.title}
            </a>
          ) : (
            <span className="resource-title">{r.title}</span>
          )}
          <button className="resource-delete" onClick={() => onDelete(r.id)} title="Remove">
            &#215;
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function TopicCard({ topic, onUpdate, showSection = false }) {
  const [expanded, setExpanded]       = useState(false)
  const [notes, setNotes]             = useState(topic.notes || '')
  const [newTitle, setNewTitle]       = useState('')
  const [newUrl, setNewUrl]           = useState('')
  const [rescheduling, setRescheduling] = useState(false)
  const [rescheduleDate, setRescheduleDate] = useState(topic.scheduledDate)
  const cardRef = useRef(null)

  const resources = topic.resources || []

  // When expanded, nudge only the nearest vertical scroll container just enough
  // to show the bottom of the card. Avoids triggering any horizontal scroll.
  useEffect(() => {
    if (!expanded || !cardRef.current) return
    const card = cardRef.current
    let el = card.parentElement
    while (el && el !== document.documentElement) {
      const { overflowY } = window.getComputedStyle(el)
      if (overflowY === 'auto' || overflowY === 'scroll') {
        const cardBottom   = card.getBoundingClientRect().bottom
        const parentBottom = el.getBoundingClientRect().bottom
        if (cardBottom > parentBottom) {
          el.scrollBy({ top: cardBottom - parentBottom + 16, behavior: 'smooth' })
        }
        return
      }
      el = el.parentElement
    }
    // Fallback: page scroll
    const cardBottom = card.getBoundingClientRect().bottom
    if (cardBottom > window.innerHeight) {
      window.scrollBy({ top: cardBottom - window.innerHeight + 16, behavior: 'smooth' })
    }
  }, [expanded])

  function handleComplete(e) {
    e.stopPropagation()
    onUpdate(topic.id, { completed: !topic.completed })
  }

  function handleConfidence(level) {
    onUpdate(topic.id, { confidence: topic.confidence === level ? 'none' : level })
  }

  function handleCycleTime(e) {
    e.stopPropagation()
    const current = topic.estimatedTime || 30
    const idx     = TIME_PRESETS.indexOf(current)
    const next    = TIME_PRESETS[(idx + 1) % TIME_PRESETS.length]
    onUpdate(topic.id, { estimatedTime: next })
  }

  function handleRescheduleConfirm() {
    if (rescheduleDate && rescheduleDate !== topic.scheduledDate) {
      onUpdate(topic.id, { scheduledDate: rescheduleDate })
    }
    setRescheduling(false)
  }

  function handleNotesBlur() {
    if (notes !== topic.notes) {
      onUpdate(topic.id, { notes })
    }
  }

  function handleAddResource(e) {
    e.preventDefault()
    if (!newUrl.trim()) return
    const resource = {
      id: Date.now().toString(),
      title: newTitle.trim() || newUrl.trim(),
      url: newUrl.trim()
    }
    onUpdate(topic.id, { resources: [...resources, resource] })
    setNewTitle('')
    setNewUrl('')
  }

  function handleDeleteResource(id) {
    onUpdate(topic.id, { resources: resources.filter(r => r.id !== id) })
  }

  if (notes !== topic.notes && document.activeElement?.tagName !== 'TEXTAREA') {
    setNotes(topic.notes || '')
  }

  return (
    <div ref={cardRef} className={`topic-card${topic.completed ? ' completed' : ''}`}>
      <div className="topic-card-header" onClick={() => setExpanded(e => !e)}>
        <button
          className={`complete-btn${topic.completed ? ' done' : ''}`}
          onClick={handleComplete}
          title={topic.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {topic.completed ? '✓' : ''}
        </button>

        <div className="topic-main">
          <div className="topic-title">{topic.title}</div>
          <div className="topic-badges">
            {showSection && (
              <span className={`badge section-${topic.section.toLowerCase()}`}>
                {topic.section}
              </span>
            )}
            <span className="badge bucket">{topic.bucket}</span>
            {topic.confidence !== 'none' && (
              <span className={`badge conf-badge conf-${topic.confidence}`}>
                {topic.confidence}
              </span>
            )}
            {resources.length > 0 && (
              <span className="badge resource-count">{resources.length} resource{resources.length > 1 ? 's' : ''}</span>
            )}
          </div>
        </div>

        <button
          className="time-badge"
          onClick={handleCycleTime}
          title="Click to change estimated time"
        >
          {formatTime(topic.estimatedTime || 30)}
        </button>
        <button className="expand-btn">{expanded ? '▲' : '▼'}</button>
      </div>

      {expanded && (
        <div className="topic-card-body">
          <div className="confidence-row">
            <span className="confidence-label">Confidence</span>
            <div className="confidence-options">
              {CONFIDENCE_LEVELS.map(level => (
                <button
                  key={level}
                  className={`conf-btn ${level}${topic.confidence === level ? ' active' : ''}`}
                  onClick={() => handleConfidence(level)}
                >
                  {level}
                </button>
              ))}
            </div>
            {rescheduling ? (
              <div className="reschedule-inline">
                <input
                  type="date"
                  className="reschedule-input"
                  value={rescheduleDate}
                  min={addDaysToStr(topic.scheduledDate, 1)}
                  onChange={e => setRescheduleDate(e.target.value)}
                  autoFocus
                />
                <button className="reschedule-confirm-btn" onClick={handleRescheduleConfirm}>
                  Confirm
                </button>
                <button className="reschedule-cancel-btn" onClick={() => setRescheduling(false)}>
                  &#215;
                </button>
              </div>
            ) : (
              <button className="postpone-topic-btn" onClick={() => { setRescheduleDate(addDaysToStr(topic.scheduledDate, 1)); setRescheduling(true) }}>
                Postpone?
              </button>
            )}
          </div>

          <textarea
            className="notes-textarea"
            placeholder="Add notes, key insights, edge cases..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            onBlur={handleNotesBlur}
            rows={3}
          />

          <div className="resources-section">
            <span className="resources-label">Resources</span>
            <ResourceList resources={resources} onDelete={handleDeleteResource} />
            <form className="resource-form" onSubmit={handleAddResource}>
              <input
                className="resource-input"
                placeholder="Title"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
              />
              <input
                className="resource-input"
                placeholder="URL"
                value={newUrl}
                onChange={e => setNewUrl(e.target.value)}
              />
              <button type="submit" className="resource-add-btn">Add</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
