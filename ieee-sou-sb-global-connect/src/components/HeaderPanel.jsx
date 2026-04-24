import ieeeSouSbLogo from '../../IEEE SOU SB Logo.png'
import souNaacLogo from '../../SOU NAAC Logo.png'
import SearchBar from './SearchBar.jsx'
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
  modulesOpen,
  setModulesOpen,
  resultCount = 0,
}) {
  return (
    <MotionHeader
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut' }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-10 p-4 md:p-6"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        {/* Top bar */}
        <div className="pointer-events-auto flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#030712]/40 p-3 shadow-2xl backdrop-blur-xl transition-all hover:bg-[#030712]/50">
          <div className="flex items-center gap-4 pl-2">
            <div className="flex items-center gap-3">
              <img 
                src={souNaacLogo} 
                alt="SOU NAAC Logo" 
                className="h-10 w-auto object-contain filter brightness-110"
              />
              <div className="h-8 w-[1px] bg-white/10"></div>
              <img 
                src={ieeeSouSbLogo} 
                alt="IEEE SOU SB Logo" 
                className="h-11 w-auto object-contain"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-col">
                <h1 className="text-xl font-bold tracking-tight text-white md:text-2xl">
                  IEEE SOU SB <span className="text-ieee-blue">Global Connect</span>
                </h1>
                <div className="flex items-center gap-2">
                  <span className="flex h-1.5 w-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                  <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">
                    {resultCount} Alumni Members
                  </span>
                </div>
              </div>
            </div>
          </div>

          <MotionButton
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setModulesOpen(!modulesOpen)}
            className="flex h-12 items-center gap-3 rounded-2xl bg-white/5 px-6 font-semibold text-white shadow-inner transition-all hover:bg-white/10"
          >
            <span className="hidden text-sm md:inline">Search & Filters</span>
            <div className={`transition-transform duration-300 ${modulesOpen ? 'rotate-180' : ''}`}>
              <svg className="h-5 w-5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </MotionButton>
        </div>

        {/* Collapsible Search & Filters */}
        <AnimatePresence>
          {modulesOpen && (
            <MotionDiv
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              className="pointer-events-auto overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#030712]/40 p-2 shadow-2xl backdrop-blur-2xl"
            >
              <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
                <MotionDiv
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="flex flex-col gap-2"
                >
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 ml-2">Search Alumni</label>
                  <SearchBar value={search} onChange={setSearch} />
                </MotionDiv>

                <MotionDiv
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="flex flex-col gap-2"
                >
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 ml-2">Filter by Region</label>
                  <Filters
                    value={filter}
                    onChange={setFilter}
                    countries={countries}
                  />
                </MotionDiv>
              </div>
            </MotionDiv>
          )}
        </AnimatePresence>
      </div>
    </MotionHeader>
  )
}

