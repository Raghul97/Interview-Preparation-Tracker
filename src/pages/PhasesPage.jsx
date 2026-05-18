import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import TopicCard from '../components/TopicCard'

const SECTIONS = ['All', 'DSA', 'LLD', 'HLD']

const SECTION_COLORS = {
  DSA: 'var(--section-dsa)',
  LLD: 'var(--section-lld)',
  HLD: 'var(--section-hld)',
}

function BucketGroup({ bucket, section, topics, onUpdate }) {
  const [open, setOpen] = useState(false)
  const total     = topics.length
  const completed = topics.filter(t => t.completed).length
  const pct       = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <div className={`bucket-group${open ? ' open' : ''}`}>
      <div className="bucket-header" onClick={() => setOpen(o => !o)}>
        <span className="bucket-chevron">{open ? '▾' : '▸'}</span>
        <span className="bucket-name">{bucket}</span>
        <span className={`badge section-${section.toLowerCase()}`}>{section}</span>
        <div className="bucket-progress-wrap">
          <div className="bucket-bar-wrap">
            <div
              className={`bucket-bar-fill ${section.toLowerCase()}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="bucket-count">{completed}/{total}</span>
        </div>
      </div>
      {open && (
        <div className="bucket-topics">
          {topics.map(topic => (
            <TopicCard
              key={topic.id}
              topic={topic}
              onUpdate={onUpdate}
              showSection={false}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function PhasesPage() {
  const { data, loading, updateTopic } = useApi()
  const [activeSection, setActiveSection] = useState('All')

  if (loading) return <div className="loading">Loading...</div>

  const { topics } = data

  const filtered = activeSection === 'All'
    ? topics
    : topics.filter(t => t.section === activeSection)

  // Group by section then bucket, preserving section order
  const grouped = {}
  for (const topic of filtered) {
    const key = `${topic.section}||${topic.bucket}`
    if (!grouped[key]) grouped[key] = { section: topic.section, bucket: topic.bucket, topics: [] }
    grouped[key].topics.push(topic)
  }

  const groups = Object.values(grouped)

  const totalFiltered   = filtered.length
  const completedFiltered = filtered.filter(t => t.completed).length

  return (
    <>
      <div className="page-header">
        <h2>Sections</h2>
        <p>All topics grouped by phase — {completedFiltered} / {totalFiltered} completed</p>
      </div>

      <div className="phases-page">
        <div className="section-tabs">
          {SECTIONS.map(sec => (
            <button
              key={sec}
              className={`section-tab${activeSection === sec ? ' active' : ''}`}
              style={activeSection === sec && sec !== 'All'
                ? { borderColor: SECTION_COLORS[sec], color: SECTION_COLORS[sec] }
                : {}
              }
              onClick={() => setActiveSection(sec)}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="bucket-list">
          {groups.map(({ section, bucket, topics: bt }) => (
            <BucketGroup
              key={`${section}-${bucket}`}
              bucket={bucket}
              section={section}
              topics={bt}
              onUpdate={updateTopic}
            />
          ))}
        </div>
      </div>
    </>
  )
}
