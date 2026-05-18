import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, doc, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../contexts/AuthContext'
import { generateInitialData } from '../seedData'

async function seedFirestore(uid) {
  const { topics } = generateInitialData()
  const batch = writeBatch(db)
  topics.forEach(topic => {
    batch.set(doc(db, 'users', uid, 'topics', topic.id), topic)
  })
  await batch.commit()
}

export function useApi() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { user } = useAuth()

  const fetchData = useCallback(async () => {
    if (!user) return
    try {
      const topicsRef = collection(db, 'users', user.uid, 'topics')
      let snapshot = await getDocs(topicsRef)

      if (snapshot.empty) {
        await seedFirestore(user.uid)
        snapshot = await getDocs(topicsRef)
      }

      const topics = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.id.localeCompare(b.id))

      setData({ topics })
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

  return { data, loading, error, updateTopic }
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

export function toDateStr(date) {
  return date.toISOString().split('T')[0]
}
