import { useState } from 'react'

const CONFIDENCE_LEVELS = ['none', 'low', 'medium', 'high']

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
  const [expanded, setExpanded] = useState(false)
  const [notes, setNotes]       = useState(topic.notes || '')
  const [newTitle, setNewTitle] = useState('')
  const [newUrl, setNewUrl]     = useState('')

  const resources = topic.resources || []

  function handleComplete(e) {
    e.stopPropagation()
    onUpdate(topic.id, { completed: !topic.completed })
  }

  function handleConfidence(level) {
    onUpdate(topic.id, { confidence: level })
  }

  function handleNotesBlur() {
    if (notes !== topic.notes) {
      onUpdate(topic.id, { notes })
    }
  }

  function handleAddResource(e) {
    e.preventDefault()
    if (!newTitle.trim() && !newUrl.trim()) return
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
    <div className={`topic-card${topic.completed ? ' completed' : ''}`}>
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
                  {level === 'none' ? '—' : level}
                </button>
              ))}
            </div>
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
                placeholder="URL (optional)"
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
