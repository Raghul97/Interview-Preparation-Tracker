import { useState, useMemo } from 'react'
import { ReactFlow, Background, Controls, Handle, Position } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useApi } from '../hooks/useApi'
import TOPICS from '../topics.json'

// ── Shared helpers ─────────────────────────────────────────

const SECTION_COLOR = { DSA: '#89b4fa', LLD: '#a6e3a1', HLD: '#f9e2af' }

function phaseLabel(bucket) {
  return bucket.replace(/^Phase \d+ - /, '')
}
function phaseNum(bucket) {
  const m = bucket.match(/^Phase (\d+)/)
  return m ? m[1] : ''
}

// ── Roadmap view (phase-level) ─────────────────────────────

const ROAD_SECTIONS = [
  { key: 'DSA', label: 'DSA', buckets: [...new Set(TOPICS.DSA.map(t => t.bucket))] },
  { key: 'LLD', label: 'LLD', buckets: [...new Set(TOPICS.LLD.map(t => t.bucket))] },
  { key: 'HLD', label: 'HLD', buckets: [...new Set(TOPICS.HLD.map(t => t.bucket))] },
]

function PhaseNode({ bucket, topics, sectionKey }) {
  const sectionTopics = topics.filter(t => t.section === sectionKey && t.bucket === bucket)
  const total = sectionTopics.length
  const done  = sectionTopics.filter(t => t.completed).length
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100)
  const status = pct === 100 ? 'done' : done > 0 ? 'active' : 'pending'
  return (
    <div className={`phase-node phase-node--${status} phase-node--${sectionKey.toLowerCase()}`}>
      <div className="phase-node-top">
        <span className="phase-node-num">{phaseNum(bucket)}</span>
        <span className="phase-node-name">{phaseLabel(bucket)}</span>
        <span className="phase-node-count">{done}/{total}</span>
      </div>
      <div className="phase-node-bar-wrap">
        <div className="phase-node-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function RoadmapView({ topics }) {
  return (
    <div className="graph-layout">
      {ROAD_SECTIONS.map(({ key, label, buckets }) => (
        <div key={key} className="graph-column">
          <div className={`graph-column-header graph-column-header--${key.toLowerCase()}`}>{label}</div>
          <div className="graph-column-body">
            {buckets.map((bucket, i) => (
              <div key={bucket} className="phase-node-wrap">
                <PhaseNode bucket={bucket} topics={topics} sectionKey={key} />
                {i < buckets.length - 1 && (
                  <div className="phase-connector">
                    <div className={`phase-connector-line phase-connector-line--${key.toLowerCase()}`} />
                    <div className={`phase-connector-arrow phase-connector-arrow--${key.toLowerCase()}`} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── DAG layout helpers ─────────────────────────────────────

const NODE_W  = 210
const NODE_H  = 56
const H_GAP   = 72
const V_GAP   = 14

function computeLevels(rawTopics) {
  const titleSet = new Set(rawTopics.map(t => t.title))
  const prereqMap = {}
  rawTopics.forEach(t => {
    prereqMap[t.title] = (t.prereqs || []).filter(p => titleSet.has(p))
  })
  const levels = {}
  const computing = new Set()
  function dfs(title) {
    if (levels[title] !== undefined) return levels[title]
    if (computing.has(title)) return 0          // cycle guard
    computing.add(title)
    const pr = prereqMap[title] || []
    levels[title] = pr.length === 0 ? 0 : Math.max(...pr.map(p => dfs(p) + 1))
    computing.delete(title)
    return levels[title]
  }
  rawTopics.forEach(t => dfs(t.title))
  return levels
}

function buildDagElements(rawTopics, completedSet, sectionKey) {
  const levels  = computeLevels(rawTopics)
  const color   = SECTION_COLOR[sectionKey]

  // Group by level, preserve JSON order within level (= phase order)
  const byLevel = {}
  rawTopics.forEach(t => {
    const l = levels[t.title] ?? 0
    if (!byLevel[l]) byLevel[l] = []
    byLevel[l].push(t)
  })

  const maxCount = Math.max(...Object.values(byLevel).map(a => a.length))

  const nodes = []
  Object.keys(byLevel)
    .sort((a, b) => +a - +b)
    .forEach(lvl => {
      const items  = byLevel[lvl]
      const offset = ((maxCount - items.length) * (NODE_H + V_GAP)) / 2
      items.forEach((t, i) => {
        nodes.push({
          id:       t.title,
          type:     'topicNode',
          position: {
            x: +lvl * (NODE_W + H_GAP),
            y: offset + i * (NODE_H + V_GAP),
          },
          data: {
            title:      t.title,
            bucket:     phaseLabel(t.bucket),
            completed:  completedSet.has(t.title),
            color,
            sectionKey,
          },
          style: { width: NODE_W },
        })
      })
    })

  const titleSet = new Set(rawTopics.map(t => t.title))
  const edges = []
  rawTopics.forEach(t => {
    ;(t.prereqs || []).forEach(p => {
      if (titleSet.has(p)) {
        edges.push({
          id:     `${p}=>${t.title}`,
          source: p,
          target: t.title,
          type:   'smoothstep',
          style:  { stroke: color, strokeWidth: 1.2, opacity: 0.3 },
        })
      }
    })
  })

  return { nodes, edges }
}

// ── Custom react-flow node ─────────────────────────────────

function TopicFlowNode({ data }) {
  const { title, bucket, completed, sectionKey } = data
  return (
    <div className={`dag-node dag-node--${sectionKey.toLowerCase()}${completed ? ' dag-node--done' : ''}`}>
      <Handle type="target" position={Position.Left}  style={{ opacity: 0, pointerEvents: 'none' }} />
      <div className="dag-node-title">{title}</div>
      <div className="dag-node-bucket">{bucket}</div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0, pointerEvents: 'none' }} />
    </div>
  )
}

const NODE_TYPES = { topicNode: TopicFlowNode }

// ── DAG section view ──────────────────────────────────────

const DAG_TABS = ['DSA', 'LLD', 'HLD']

function DagView({ topics }) {
  const [activeSection, setActiveSection] = useState('DSA')

  const completedSet = useMemo(
    () => new Set(
      topics
        .filter(t => t.section === activeSection && t.completed)
        .map(t => t.title)
    ),
    [topics, activeSection]
  )

  const { nodes, edges } = useMemo(
    () => buildDagElements(TOPICS[activeSection], completedSet, activeSection),
    [activeSection, completedSet]
  )

  return (
    <div className="dag-outer">
      <div className="dag-tab-row">
        {DAG_TABS.map(s => (
          <button
            key={s}
            onClick={() => setActiveSection(s)}
            className={`dag-tab dag-tab--${s.toLowerCase()}${activeSection === s ? ' active' : ''}`}
          >
            {s}
          </button>
        ))}
        <span className="dag-tab-hint">
          {TOPICS[activeSection].filter(t => t.prereqs).length} of {TOPICS[activeSection].length} topics have prerequisites
        </span>
      </div>
      <div className="dag-wrap">
        <ReactFlow
          key={activeSection}
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.1 }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnScroll
          zoomOnScroll
          proOptions={{ hideAttribution: true }}
        >
          <Background color="var(--border)" gap={28} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────

export default function GraphPage() {
  const { data, loading } = useApi()
  const [view, setView] = useState('roadmap')

  if (loading || !data) return <div className="loading">Loading...</div>

  const { topics } = data

  return (
    <div className="graph-page">
      <div className="page-header graph-page-header">
        <div className="graph-header-left">
          <h2>{view === 'roadmap' ? 'Roadmap' : 'Dependencies'}</h2>
          <p>
            {view === 'roadmap'
              ? 'Phase-by-phase roadmap — complete earlier phases before moving on'
              : 'Topic-level prerequisite graph — pan and zoom to explore'}
          </p>
        </div>
        <div className="graph-view-toggle">
          <button
            className={`graph-view-btn${view === 'roadmap' ? ' active' : ''}`}
            onClick={() => setView('roadmap')}
          >
            Roadmap
          </button>
          <button
            className={`graph-view-btn${view === 'dag' ? ' active' : ''}`}
            onClick={() => setView('dag')}
          >
            Dependencies
          </button>
        </div>
      </div>

      {view === 'roadmap'
        ? <RoadmapView topics={topics} />
        : <DagView topics={topics} />
      }
    </div>
  )
}
