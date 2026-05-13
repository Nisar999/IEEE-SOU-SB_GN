import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import MapView from '../components/map/MapView.jsx'
import HeaderPanel from '../components/HeaderPanel.jsx'
import { loadAlumni } from '../services/alumniSource.js'

const MotionDiv = motion.div

export default function Home() {
  const [alumni, setAlumni] = useState([])
  const [introDone, setIntroDone] = useState(false)
  const [modulesOpen, setModulesOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filter, setFilter] = useState({ country: '' })
  const [selectedAlumni, setSelectedAlumni] = useState(null)

  // 1. Data Loading + Polling
  useEffect(() => {
    let mounted = true
    
    const fetchData = async (isSilent = false) => {
      try {
        const data = await loadAlumni()
        if (!mounted) return
        
        // Only update if data changed (simple length check or deep comparison could be added)
        setAlumni(prev => {
          if (JSON.stringify(prev) === JSON.stringify(data)) return prev
          return Array.isArray(data) ? data : []
        })
      } catch (err) {
        console.error("Polling error:", err)
      }
    }

    // Initial load
    fetchData()

    // Polling every 30 seconds
    const interval = setInterval(() => {
      fetchData(true)
    }, 30000)

    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  // 2. Debounce Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const countries = useMemo(
    () => Array.from(new Set(alumni.map((a) => a.country).filter(Boolean))).sort(),
    [alumni],
  )

  const years = useMemo(
    () => Array.from(new Set(alumni.map((a) => a.graduationYear).filter(Boolean))).sort((a,b) => a - b),
    [alumni],
  )

  const skills = useMemo(() => {
    const allSkills = new Set()
    alumni.forEach(a => {
      if (Array.isArray(a.skills)) {
        a.skills.forEach(s => allSkills.add(s))
      }
    })
    return Array.from(allSkills).sort()
  }, [alumni])

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return alumni.filter((a) => {
      const matchesSearch =
        !q ||
        String(a.name || '').toLowerCase().includes(q) ||
        String(a.company || '').toLowerCase().includes(q) ||
        String(a.country || '').toLowerCase().includes(q)

      const matchesCountry = !filter.country || a.country === filter.country
      const matchesYear = !filter.year || String(a.graduationYear) === String(filter.year)
      const matchesSkill = !filter.skill || (Array.isArray(a.skills) && a.skills.includes(filter.skill))

      return matchesSearch && matchesCountry && matchesYear && matchesSkill
    })
  }, [alumni, filter, debouncedSearch])

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#030712]">
      <div className="relative h-full w-full">
        <MapView 
          alumni={filtered} 
          onIntroDone={() => setIntroDone(true)} 
          selectedAlumni={selectedAlumni}
          onSelect={setSelectedAlumni}
        />

        {introDone && (
          <HeaderPanel
            introDone={introDone}
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            countries={countries}
            years={years}
            skills={skills}
            modulesOpen={modulesOpen}
            setModulesOpen={setModulesOpen}
            resultCount={filtered.length}
            results={search.trim().length > 0 ? filtered.slice(0, 5) : []}
            onResultClick={(a) => {
              setSelectedAlumni(a)
              setSearch('')
            }}
          />
        )}

        {/* No Results Overlay */}
        <AnimatePresence>
          {filtered.length === 0 && alumni.length > 0 && (
            <MotionDiv 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
            >
              <div className="rounded-[2.5rem] border border-white/10 bg-[#030712]/60 px-12 py-10 text-center shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
                <div className="mb-4 text-3xl font-extrabold text-white">No Results Found</div>
                <p className="mx-auto max-w-xs text-sm leading-relaxed text-slate-400">
                  We couldn't find any alumni matching your current filter criteria.
                </p>
                <button 
                  onClick={() => {
                    setSearch('')
                    setFilter({ country: '' })
                  }}
                  className="pointer-events-auto mt-8 rounded-2xl bg-ieee-blue px-10 py-4 text-sm font-bold text-white shadow-lg shadow-ieee-blue/20 transition-all hover:bg-[#00528b] active:scale-95"
                >
                  Clear All Filters
                </button>
              </div>
            </MotionDiv>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}


