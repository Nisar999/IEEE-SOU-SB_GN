import { collection, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import alumniData from '../data/alumni.json'

function cleanStr(v) {
  if (v === null || v === undefined) return ''
  const s = String(v).trim()
  return s.toLowerCase() === 'nan' ? '' : s
}

export async function loadAlumni() {
  let raw = []
  
  try {
    const querySnapshot = await getDocs(collection(db, 'global_alumni'))
    if (!querySnapshot.empty) {
      raw = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      console.log(`[alumniSource] loaded ${raw.length} alumni from Firebase`)
    } else {
      throw new Error('Firebase collection empty')
    }
  } catch (error) {
    console.warn('[alumniSource] Firebase load failed, falling back to local JSON.', error)
    raw = Array.isArray(alumniData) ? alumniData : []
  }

  const cleaned = raw.map((a, idx) => ({
    // Ensure we keep the fields used by the UI components
    id: cleanStr(a.id) || String(idx + 1),
    name: cleanStr(a.name),
    profilePhoto: cleanStr(a.profilePhoto),
    company: cleanStr(a.company),
    role: cleanStr(a.role || a.occupation),
    graduationYear:
      a.graduationYear === null || a.graduationYear === undefined
        ? null
        : Number(a.graduationYear),
    branch: cleanStr(a.branch),
    country: cleanStr(a.country),
    city: cleanStr(a.city),
    lat: Number(a.lat),
    lng: Number(a.lng),
    linkedin: cleanStr(a.linkedin),
    skills: Array.isArray(a.skills)
      ? a.skills
      : typeof a.skills === 'string'
        ? (() => { try { return JSON.parse(a.skills) } catch { return [] } })()
        : [],
    mentorAvailable: Boolean(a.mentorAvailable),
  }))

  // Apply coordinate jitter for stacked markers
  const grouped = {}
  cleaned.forEach(a => {
    const key = `${a.lat},${a.lng}`
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(a)
  })

  Object.values(grouped).forEach(group => {
    if (group.length > 1) {
      group.forEach((a, index) => {
        if (index > 0) {
          const angle = index * 137.5 * (Math.PI / 180)
          const radius = 0.05 + (0.02 * index)
          a.lat += Math.cos(angle) * radius
          a.lng += Math.sin(angle) * radius
        }
      })
    }
  })

  console.log(`[alumniSource] processed ${cleaned.length} alumni records`)
  return cleaned
}

