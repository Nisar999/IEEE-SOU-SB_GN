export default function SearchBar({ value, onChange }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-glass backdrop-blur-glass">
      <label className="block text-xs font-medium tracking-wide text-slate-200/80">
        Search
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Name, company, country..."
        className="mt-1 w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-400 outline-none"
      />
    </div>
  )
}
