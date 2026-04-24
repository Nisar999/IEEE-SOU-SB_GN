import alumniData from '../data/alumni.json'

function cleanStr(v) {
  if (v === null || v === undefined) return ''
  const s = String(v).trim()
  return s.toLowerCase() === 'nan' ? '' : s
}

export async function loadAlumni() {
  // Maintaining async signature to avoid breaking Home.jsx
  // but returning local data instantly.
  const raw = Array.isArray(alumniData) ? alumniData : []

  const cleaned = raw.map((a, idx) => ({
    // Ensure we keep the fields used by the UI components
    id: cleanStr(a.id) || String(idx + 1),
    name: cleanStr(a.name),
    profilePhoto: cleanStr(a.profilePhoto),
    company: cleanStr(a.company),
    occupation: cleanStr(a.occupation || a.role),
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
    skills: Array.isArray(a.skills) ? a.skills : [],
    mentorAvailable: Boolean(a.mentorAvailable),
  }))

  console.log(`[alumniSource] loaded ${cleaned.length} alumni from local JSON`)
  return cleaned
}

