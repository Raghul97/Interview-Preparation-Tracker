import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, doc, updateDoc, writeBatch, setDoc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../contexts/AuthContext'
import { generateInitialData, replanFromDate } from '../seedData'

async function seedFirestore(uid, startDate, maxDailyMins = 150) {
  const { topics } = generateInitialData(startDate, maxDailyMins)
  const batch = writeBatch(db)
  topics.forEach(topic => {
    batch.set(doc(db, 'users', uid, 'topics', topic.id), topic)
  })
  await batch.commit()
}

function sortTopics(docs) {
  return docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.id.localeCompare(b.id))
}

export function useApi() {
  const [data, setData]           = useState(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [planStart, setPlanStart]           = useState(undefined) // undefined=loading, null=not set, string=date
  const [maxDailyMins, setMaxDailyMins]     = useState(150)
  const { user } = useAuth()

  const fetchData = useCallback(async () => {
    if (!user) return
    try {
      const planRef   = doc(db, 'users', user.uid, 'settings', 'plan')
      const topicsRef = collection(db, 'users', user.uid, 'topics')

      // Fetch settings and topics independently so a rules miss on settings
      // doesn't block the whole load (backward-compatible with old rules).
      let startDate    = null
      let dailyMins    = 150
      try {
        const planSnap = await getDoc(planRef)
        if (planSnap.exists()) {
          startDate = planSnap.data().startDate ?? null
          dailyMins = planSnap.data().maxDailyMins ?? 150
        }
      } catch {
        // settings subcollection not yet in security rules — degrade gracefully
      }

      let snap = await getDocs(topicsRef)

      if (!startDate) {
        if (!snap.empty) {
          // Existing user — infer start date from earliest topic
          const all = snap.docs.map(d => d.data())
          startDate = all.reduce(
            (min, t) => t.scheduledDate < min ? t.scheduledDate : min,
            all[0].scheduledDate
          )
          // Try to persist; silently skip if rules haven't been updated yet
          try { await setDoc(planRef, { startDate }) } catch { /* noop */ }
        }
        // else: brand-new user, startDate stays null → show onboarding
      } else if (snap.empty) {
        // Settings saved but topics missing — re-seed
        await seedFirestore(user.uid, startDate, dailyMins)
        snap = await getDocs(topicsRef)
      }

      setPlanStart(startDate)
      setMaxDailyMins(dailyMins)
      setData({ topics: snap.empty ? [] : sortTopics(snap.docs) })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { fetchData() }, [fetchData])

  const updateTopic = async (id, updates) => {
    setData(prev => ({
      ...prev,
      topics: prev.topics.map(t => t.id === id ? { ...t, ...updates } : t),
    }))
    await updateDoc(doc(db, 'users', user.uid, 'topics', id), updates)
  }

  const shiftTopics = async (daysDelta) => {
    const today = toDateStr(new Date())
    const batch = writeBatch(db)
    const updatedTopics = data.topics.map(t => {
      if (t.completed || t.scheduledDate < today) return t
      const newDate = addDaysToStr(t.scheduledDate, daysDelta)
      batch.update(doc(db, 'users', user.uid, 'topics', t.id), { scheduledDate: newDate })
      return { ...t, scheduledDate: newDate }
    })
    setData(prev => ({ ...prev, topics: updatedTopics }))
    await batch.commit()
  }

  const savePlanStart = useCallback(async (dateStr, dailyMins = 150) => {
    const planRef   = doc(db, 'users', user.uid, 'settings', 'plan')
    const topicsRef = collection(db, 'users', user.uid, 'topics')
    try { await setDoc(planRef, { startDate: dateStr, maxDailyMins: dailyMins }) } catch { /* noop */ }
    await seedFirestore(user.uid, dateStr, dailyMins)
    const snap = await getDocs(topicsRef)
    setPlanStart(dateStr)
    setMaxDailyMins(dailyMins)
    setData({ topics: sortTopics(snap.docs) })
  }, [user])

  // Move today's incomplete tasks to targetDate only — no cascade
  const moveTodayPending = async (targetDate) => {
    const today = toDateStr(new Date())
    const batch = writeBatch(db)
    const updatedTopics = data.topics.map(t => {
      if (t.completed || t.scheduledDate !== today) return t
      batch.update(doc(db, 'users', user.uid, 'topics', t.id), { scheduledDate: targetDate })
      return { ...t, scheduledDate: targetDate }
    })
    setData(prev => ({ ...prev, topics: updatedTopics }))
    await batch.commit()
  }

  // Move today's incomplete tasks to targetDate AND shift tasks on/after targetDate
  // to make room — tasks between tomorrow and targetDate are left untouched.
  const moveAndCascade = async (targetDate) => {
    const today = toDateStr(new Date())
    const batch = writeBatch(db)
    const updatedTopics = data.topics.map(t => {
      if (t.completed) return t
      if (t.scheduledDate === today) {
        // today's incomplete → move to target
        batch.update(doc(db, 'users', user.uid, 'topics', t.id), { scheduledDate: targetDate })
        return { ...t, scheduledDate: targetDate }
      }
      if (t.scheduledDate >= targetDate) {
        // tasks on/after target → shift by 1 to make room (insertion, not gap)
        const newDate = addDaysToStr(t.scheduledDate, 1)
        batch.update(doc(db, 'users', user.uid, 'topics', t.id), { scheduledDate: newDate })
        return { ...t, scheduledDate: newDate }
      }
      return t // tasks between tomorrow and day before target — unchanged
    })
    setData(prev => ({ ...prev, topics: updatedTopics }))
    await batch.commit()
  }

  // Re-plan every incomplete topic from tomorrow using the combined bin-packing
  // logic — same algorithm as the initial seed, so HLD days stay balanced with DSA.
  const replanFromTomorrow = useCallback(async () => {
    const tomorrow = addDaysToStr(toDateStr(new Date()), 1)
    const rescheduled = replanFromDate(data.topics, tomorrow, maxDailyMins)

    // Build id → newDate map from the re-planned result
    const newDates = {}
    rescheduled.forEach(t => { newDates[t.id] = t.scheduledDate })

    const batch = writeBatch(db)
    const updatedTopics = data.topics.map(t => {
      if (t.completed) return t
      const newDate = newDates[t.id]
      if (!newDate || newDate === t.scheduledDate) return t
      batch.update(doc(db, 'users', user.uid, 'topics', t.id), { scheduledDate: newDate })
      return { ...t, scheduledDate: newDate }
    })

    setData(prev => ({ ...prev, topics: updatedTopics }))
    await batch.commit()
  }, [data, user, maxDailyMins])

  return { data, loading, error, updateTopic, shiftTopics, moveTodayPending, moveAndCascade, replanFromTomorrow, planStart, maxDailyMins, savePlanStart }
}

export function computeStreak(topics) {
  const completedDates = new Set(
    topics.filter(t => t.completed).map(t => t.scheduledDate)
  )
  let streak = 0
  const date = new Date()
  while (true) {
    const dateStr = date.toISOString().split('T')[0]
    if (completedDates.has(dateStr)) {
      streak++
      date.setDate(date.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}

// Timezone-safe: shift a YYYY-MM-DD string by N days using pure UTC arithmetic
export function addDaysToStr(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const result = new Date(Date.UTC(y, m - 1, d + days))
  return result.toISOString().split('T')[0]
}

// Use local calendar date so "today" matches the user's clock, not UTC
export function toDateStr(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
