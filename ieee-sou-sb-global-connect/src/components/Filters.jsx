import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Check } from 'lucide-react'

function CustomDropdown({ label, value, onChange, options }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const selectedOption = options.find(o => o.value === value) || options[0]

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="rounded-2xl border border-white/10 bg-[#0D1117]/40 px-4 py-3 shadow-glass backdrop-blur-glass">
        <label className="block text-[10px] font-bold uppercase tracking-widest text-[#C9D1D9]/40 mb-1">
          {label}
        </label>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex w-full items-center justify-between text-sm font-medium text-[#C9D1D9] outline-none"
        >
          <span className="truncate">{selectedOption.label}</span>
          <ChevronDown className={`ml-2 h-4 w-4 text-[#58A6FF]/60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 4, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute z-[60] mt-2 w-full max-h-60 overflow-y-auto rounded-2xl border border-white/10 bg-[#0D1117]/95 shadow-2xl backdrop-blur-3xl custom-scrollbar"
            onWheel={(e) => e.stopPropagation()}
          >
            <div className="py-2">
              {options.map((o) => (
                <button
                  key={o.value}
                  onClick={() => {
                    onChange(o.value)
                    setIsOpen(false)
                  }}
                  className={`flex w-full items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-white/5 ${
                    o.value === value ? 'bg-[#58A6FF]/10 text-[#58A6FF] font-semibold' : 'text-[#C9D1D9]/70'
                  }`}
                >
                  <span className="truncate">{o.label}</span>
                  {o.value === value && <Check className="h-4 w-4 text-[#58A6FF]" />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Filters({ countries, years = [], value, onChange }) {
  return (
    <div className="flex flex-col gap-3">
      <CustomDropdown
        label="Country"
        value={value.country || ''}
        onChange={(country) => onChange({ ...value, country })}
        options={[
          { value: '', label: 'All Countries' },
          ...countries.map((c) => ({ value: c, label: c })),
        ]}
      />
      <CustomDropdown
        label="Graduation Year"
        value={value.year || ''}
        onChange={(year) => onChange({ ...value, year })}
        options={[
          { value: '', label: 'All Years' },
          ...years.map((y) => ({ value: y, label: String(y) })),
        ]}
      />
    </div>
  )
}
