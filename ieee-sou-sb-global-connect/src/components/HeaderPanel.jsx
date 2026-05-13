import ieeeSouSbLogo from '../assets/logos/ieee_sou_sb_logo.png'
import souNaacLogo from '../assets/logos/sou_naac_logo.png'
import Filters from './Filters.jsx'
import { motion, AnimatePresence } from 'framer-motion'

const MotionHeader = motion.header
const MotionButton = motion.button
const MotionDiv = motion.div

export default function HeaderPanel({
  search,
  setSearch,
  filter,
  setFilter,
  countries,
  years,
  skills,
  modulesOpen,
  setModulesOpen,
  resultCount = 0,
  results = [],
  onResultClick = () => { },
}) {
  return (
    <>
      {/* Top Left: Logos */}
      <motion.a
        href="https://main-ieeesousb.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="fixed left-4 top-4 md:left-6 md:top-6 z-50 flex items-center gap-2 md:gap-3 rounded-2xl border border-white/10 bg-[#0D1117]/60 p-2 md:p-2.5 shadow-2xl backdrop-blur-xl"
      >
        <img
          src={souNaacLogo}
          alt="SOU NAAC Logo"
          className="h-8 md:h-9.5 w-auto object-contain filter brightness-110"
        />
        <div className="h-4 md:h-5 w-[1px] bg-white/10"></div>
        <img
          src={ieeeSouSbLogo}
          alt="IEEE SOU SB Logo"
          className="h-4.5 md:h-6 w-auto object-contain"
        />
      </motion.a>

      {/* Top Right: Filters Toggle */}
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="fixed right-4 top-4 md:right-6 md:top-6 z-50"
      >
        <MotionButton
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setModulesOpen(!modulesOpen)}
          className={`flex h-8 md:h-9.5 items-center gap-2 md:gap-2.5 rounded-2xl border border-white/10 px-4 md:px-5 font-bold text-[#C9D1D9] shadow-2xl backdrop-blur-xl transition-all ${modulesOpen ? 'bg-[#58A6FF] text-[#0D1117] border-[#58A6FF]' : 'bg-[#0D1117]/60 hover:bg-white/5'
            }`}
        >
          <span className="text-[10px] md:text-[11px] uppercase tracking-[0.2em]">Filters</span>
          <div className={`transition-transform duration-300 ${modulesOpen ? 'rotate-180' : ''}`}>
            <svg className="h-3.5 w-3.5 md:h-4 w-4 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </MotionButton>
      </motion.div>

      {/* Advanced Filters Overlay */}
      <AnimatePresence>
        {modulesOpen && (
          <MotionDiv
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="fixed left-4 right-4 top-16 md:left-auto md:right-6 md:top-24 z-50 md:w-96 rounded-3xl md:rounded-[2rem] border border-white/10 bg-[#0D1117]/95 p-1 shadow-2xl backdrop-blur-3xl"
          >
            <div className="flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between ml-1 mb-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Filter Alumni</label>
                <button
                  onClick={() => setModulesOpen(false)}
                  className="md:hidden text-slate-500 hover:text-white"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <Filters
                value={filter}
                onChange={setFilter}
                countries={countries}
                years={years}
                skills={skills}
              />
            </div>
          </MotionDiv>
        )}
      </AnimatePresence>

      {/* Center Bottom: Dynamic Island Search Bar */}
      <div className="fixed bottom-6 md:bottom-10 left-4 right-4 md:left-1/2 z-50 md:-translate-x-1/2 flex justify-center">
        <div className="relative w-full max-w-[500px]">
          {/* Search Results Dropdown */}
          <AnimatePresence>
            {search.trim().length > 0 && results.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute bottom-full mb-4 w-full overflow-hidden rounded-3xl md:rounded-[2rem] border border-white/10 bg-[#0D1117]/95 shadow-2xl backdrop-blur-3xl"
              >
                <div className="flex flex-col p-2 max-h-[60vh] overflow-y-auto">
                  {results.map((alumnus) => (
                    <button
                      key={alumnus.id}
                      onClick={() => onResultClick(alumnus)}
                      className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all hover:bg-white/5 active:scale-[0.98]"
                    >
                      <div className="flex h-10 w-10 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-full bg-[#58A6FF]/10 text-[#58A6FF]">
                        <svg className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <div className="flex flex-1 flex-col overflow-hidden">
                        <span className="truncate text-sm font-bold text-white">{alumnus.name}</span>
                        <div className="flex items-center gap-2 truncate text-[10px] md:text-[11px] text-slate-400">
                          <span className="truncate">{alumnus.company}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-600"></span>
                          <span className="truncate">{alumnus.country}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            layout
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              type: 'spring',
              stiffness: 260,
              damping: 20,
              delay: 1
            }}
            className="group relative flex w-full items-center overflow-hidden rounded-full border border-white/10 bg-[#0D1117]/70 p-2 shadow-2xl backdrop-blur-2xl transition-all duration-500 hover:bg-[#0D1117]/90 hover:shadow-[0_0_40px_rgba(88,166,255,0.2)]"
          >
            {/* Result Count Badge */}
            <div className="flex h-10 items-center gap-2 rounded-full bg-white/5 pl-4 pr-3 md:pl-5 md:pr-4 mr-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]"></span>
              </span>
              <span className="text-[10px] md:text-[11px] font-bold tracking-widest text-[#C9D1D9]/70 uppercase">
                {resultCount}
              </span>
            </div>

            {/* Search Input */}
            <div className="flex flex-1 items-center px-1 md:px-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Alumni..."
                className="w-full bg-transparent text-xs md:text-sm font-medium text-white placeholder:text-slate-500 outline-none"
              />
            </div>

            {/* Icon */}
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 mr-1 text-[#C9D1D9]/50 group-hover:text-[#58A6FF] transition-colors shrink-0">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  )
}

