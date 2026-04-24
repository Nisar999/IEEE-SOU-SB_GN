function Select({ label, value, onChange, options }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-glass backdrop-blur-glass">
      <label className="block text-xs font-medium tracking-wide text-slate-200/80">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-transparent text-sm text-slate-100 outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-slate-950">
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function Filters({ countries, value, onChange }) {
  return (
    <Select
      label="Country"
      value={value.country}
      onChange={(country) => onChange({ ...value, country })}
      options={[
        { value: '', label: 'All' },
        ...countries.map((c) => ({ value: c, label: c })),
      ]}
    />
  )
}
