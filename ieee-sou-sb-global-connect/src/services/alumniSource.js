import { fetchFromSheets } from './sheetsApi'
import alumniData from '../data/alumni.json'
import { standardizeCountry } from '../utils/countries'

function cleanStr(v) {
  if (v === null || v === undefined) return ''
  const s = String(v).trim()
  return s.toLowerCase() === 'nan' ? '' : s
}

export async function loadAlumni(includeHidden = false) {
  let raw = []

  try {
    const data = await fetchFromSheets()
    if (data && Array.isArray(data)) {
      raw = data
      console.log(`[alumniSource] loaded ${raw.length} alumni from Google Sheets`)
    } else {
      throw new Error('Google Sheets response empty or invalid')
    }
  } catch (error) {
    console.warn('[alumniSource] Google Sheets load failed, falling back to local JSON.', error)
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
    country: standardizeCountry(a.country) || cleanStr(a.country),
    city: cleanStr(a.city),
    lat: Number(a.lat),
    lng: Number(a.lng),
    linkedin: cleanStr(a.linkedin),
    isHidden: Boolean(a.isHidden),
    location: cleanStr(a.location)
  }))

  let filteredCleaned = includeHidden ? cleaned : cleaned.filter(a => !a.isHidden)

  // Apply coordinate jitter for stacked markers
  const grouped = {}
  filteredCleaned.forEach(a => {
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

  console.log(`[alumniSource] processed ${filteredCleaned.length} alumni records`)
  return filteredCleaned
}

