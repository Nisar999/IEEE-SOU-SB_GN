import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'

const MotionDiv = motion.div

export default function AlumniCard({ data, onClose }) {
  // Close on Escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [onClose])

  if (!data) return null

  return (
    <AnimatePresence>
      <MotionDiv
        initial={{ x: '100%', opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed bottom-0 right-0 top-0 z-50 flex h-full w-full flex-col border-l border-white/10 bg-ieee-darkBg/80 shadow-2xl backdrop-blur-xl md:w-[420px] pointer-events-auto"
      >
        {/* Header / Close */}
        <div className="flex items-center justify-between border-b border-white/5 p-6">
          <div className="text-sm font-bold tracking-widest text-ieee-blue uppercase">
            Alumni Profile
          </div>
          <button
            onClick={onClose}
            className="group flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-colors hover:bg-white/10"
            aria-label="Close panel"
          >
            <span className="text-xl text-slate-300 transition-transform group-hover:scale-110">✕</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-tr from-ieee-blue to-cyan-400 opacity-30 blur-md"></div>
              <img
                src={data.profilePhoto || 'https://placehold.co/128x128/0a192f/ffffff?text=' + data.name?.[0]}
                alt={data.name}
                className="relative h-32 w-32 rounded-3xl border-2 border-white/10 object-cover shadow-2xl"
              />
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white">{data.name}</h2>
            <p className="mt-2 text-lg font-medium text-slate-200">{data.role}</p>
            <p className="text-sm text-slate-400">{data.company}</p>

            <div className="mt-4 flex items-center gap-2 rounded-full border border-white/5 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-300">
              <span className="h-2 w-2 rounded-full bg-green-400"></span>
              {[data.city, data.country].filter(Boolean).join(', ')}
            </div>
          </div>

          <div className="mt-10 space-y-6">
            {/* Meta Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4 transition-colors hover:bg-white/[0.08]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Branch</div>
                <div className="mt-1 text-sm font-medium text-slate-200">{data.branch || 'N/A'}</div>
              </div>
              <div className="rounded-2xl border border-white/5 bg-white/5 p-4 transition-colors hover:bg-white/[0.08]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Graduation</div>
                <div className="mt-1 text-sm font-medium text-slate-200">{data.graduationYear || 'N/A'}</div>
              </div>
            </div>

            {/* Skills */}
            {data.skills?.length > 0 && (
              <div>
                <div className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Expertise</div>
                <div className="flex flex-wrap gap-2">
                  {data.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-white/5 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        {data.linkedin && (
          <div className="border-t border-white/5 p-6">
            <a
              href={data.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ieee-blue py-4 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#00528b] hover:shadow-ieee-blue/20 active:scale-[0.98]"
            >
              <span>View LinkedIn Profile</span>
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
              </svg>
            </a>
          </div>
        )}
      </MotionDiv>
    </AnimatePresence>
  )
}


