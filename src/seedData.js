import TOPICS from './topics.json'

function addDaysToStr(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().split('T')[0]
}

function localDateStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

// ── Scheduler ─────────────────────────────────────────────
//
// Single combined daily pool — HLD/LLD and DSA share one budget so every day
// adds up to ≈ maxDailyMins regardless of individual topic sizes.
//
// Phase 1 (LLD + DSA):  LLD fills the primary slot (~60 % of day), DSA fills
//   whatever remains until the soft cap (maxDailyMins + 15 min).
// Phase 2 (HLD + DSA):  same split, continuing the same DSA queue.
//
// When one queue is exhausted the other expands to use the full day budget.
// OVERFLOW = 15 min: prevents tiny-day artefacts without letting any day
// run more than 15 min over the target.

const OVERFLOW_MINS = 15

function makeTopic(section, raw, dateStr) {
  return {
    section,
    bucket:        raw.bucket,
    title:         raw.title,
    scheduledDate: dateStr,
    completed:     false,
    confidence:    'none',
    notes:         '',
    resources:     [],
    estimatedTime: raw.est || 30,
  }
}

function buildSchedule(lldList, hldList, dsaList, maxDailyMins, startDate) {
  // Primary slot ≈ 60 % of day for LLD/HLD; soft cap adds 15 min of tolerance
  const primaryBudget  = Math.round(maxDailyMins * 0.6)
  const primarySoftCap = primaryBudget + OVERFLOW_MINS
  const totalSoftCap   = maxDailyMins + OVERFLOW_MINS

  const result = []
  let iLLD = 0, iHLD = 0, iDSA = 0
  let dayOffset = 0
  let phase2 = false   // false = LLD active, true = HLD active

  while (iLLD < lldList.length || iHLD < hldList.length || iDSA < dsaList.length) {
    let dayUsed = 0
    const dateStr = addDaysToStr(startDate, dayOffset)

    // ── Fill primary section (LLD or HLD) ─────────────────
    const mainList    = phase2 ? hldList : lldList
    const mainSection = phase2 ? 'HLD'   : 'LLD'
    let   mi          = phase2 ? iHLD    : iLLD

    // If DSA is exhausted, let the primary section fill the entire day
    const mainCap = iDSA >= dsaList.length ? totalSoftCap : primarySoftCap

    while (mi < mainList.length) {
      const est = mainList[mi].est || 30
      if (dayUsed > 0 && dayUsed + est > mainCap) break
      result.push(makeTopic(mainSection, mainList[mi], dateStr))
      dayUsed += est
      mi++
    }
    if (phase2) iHLD = mi; else iLLD = mi

    // ── Fill DSA with whatever budget remains ──────────────
    // If the primary section is exhausted, DSA can use the whole day budget
    const dsaCap = mi >= mainList.length ? totalSoftCap : totalSoftCap

    while (iDSA < dsaList.length) {
      const est = dsaList[iDSA].est || 30
      if (dayUsed > 0 && dayUsed + est > dsaCap) break
      result.push(makeTopic('DSA', dsaList[iDSA], dateStr))
      dayUsed += est
      iDSA++
    }

    dayOffset++

    // Switch to phase 2 once LLD is done
    if (!phase2 && iLLD >= lldList.length) phase2 = true
  }

  return result
}

export function generateInitialData(startDate, maxDailyMins = 150) {
  const base   = startDate || localDateStr()
  const topics = buildSchedule(TOPICS.LLD, TOPICS.HLD, TOPICS.DSA, maxDailyMins, base)
  let uid = 1
  return { topics: topics.map(t => ({ ...t, id: `topic-${uid++}` })) }
}

// Re-plans all incomplete topics starting from `startDate` using the same
// combined-pool logic. Preserves every field on each topic (id, notes,
// confidence, resources…) — only `scheduledDate` is updated.
// Existing sort order (by scheduledDate then id) keeps the original learning
// sequence intact within each section.
export function replanFromDate(existingTopics, startDate, maxDailyMins = 150) {
  const byDate = (a, b) =>
    a.scheduledDate.localeCompare(b.scheduledDate) || a.id.localeCompare(b.id)

  const incomplete = existingTopics.filter(t => !t.completed)
  const lld = incomplete.filter(t => t.section === 'LLD').sort(byDate)
  const hld = incomplete.filter(t => t.section === 'HLD').sort(byDate)
  const dsa = incomplete.filter(t => t.section === 'DSA').sort(byDate)

  // Reuse buildSchedule but pass existing topic objects; use estimatedTime
  // (Firestore field) instead of est (topics.json field).
  return buildScheduleFromExisting(lld, hld, dsa, maxDailyMins, startDate)
}

function buildScheduleFromExisting(lldList, hldList, dsaList, maxDailyMins, startDate) {
  const primarySoftCap = Math.round(maxDailyMins * 0.6) + OVERFLOW_MINS
  const totalSoftCap   = maxDailyMins + OVERFLOW_MINS

  const result = []
  let iLLD = 0, iHLD = 0, iDSA = 0, dayOffset = 0
  let phase2 = lldList.length === 0   // skip straight to phase 2 if LLD is done

  while (iLLD < lldList.length || iHLD < hldList.length || iDSA < dsaList.length) {
    let dayUsed = 0
    const dateStr = addDaysToStr(startDate, dayOffset)

    const mainList    = phase2 ? hldList : lldList
    const mainSection = phase2 ? 'HLD'   : 'LLD'
    let   mi          = phase2 ? iHLD    : iLLD
    const mainCap     = iDSA >= dsaList.length ? totalSoftCap : primarySoftCap

    while (mi < mainList.length) {
      const est = mainList[mi].estimatedTime || 30
      if (dayUsed > 0 && dayUsed + est > mainCap) break
      result.push({ ...mainList[mi], scheduledDate: dateStr })
      dayUsed += est
      mi++
    }
    if (phase2) iHLD = mi; else iLLD = mi

    while (iDSA < dsaList.length) {
      const est = dsaList[iDSA].estimatedTime || 30
      if (dayUsed > 0 && dayUsed + est > totalSoftCap) break
      result.push({ ...dsaList[iDSA], scheduledDate: dateStr })
      dayUsed += est
      iDSA++
    }

    dayOffset++
    if (!phase2 && iLLD >= lldList.length) phase2 = true
  }

  return result
}
