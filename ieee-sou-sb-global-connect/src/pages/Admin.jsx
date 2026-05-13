import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadAlumni } from '../services/alumniSource'
import { postToSheets } from '../services/sheetsApi'
import { geocode, extractCoordsFromGoogleMaps } from '../utils/geocoding'

export default function Admin() {
  const [alumni, setAlumni] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [showHiddenList, setShowHiddenList] = useState(false)

  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  const [confirm, setConfirm] = useState({ show: false, message: '', onConfirm: null })
  
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const askConfirm = (message, onConfirm) => {
    setConfirm({ show: true, message, onConfirm })
  }
  const [formData, setFormData] = useState({
    id: '', name: '', company: '', role: '',
    country: '', city: '', graduationYear: '', 
    linkedin: '', location: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const data = await loadAlumni(true)
      setAlumni(data)
    } catch (e) {
      setError('Failed to load data. ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = (id) => {
    askConfirm('Are you sure you want to delete this alumni record? This action cannot be undone.', async () => {
      try {
        // Optimistic UI update
        setAlumni(prev => prev.filter(a => a.id !== id))

        // Apps Script API call
        await postToSheets('DELETE', { id })
        showToast('Record deleted successfully.')
      } catch (e) {
        showToast('Delete failed. ' + e.message, 'error')
        fetchData() // Revert UI on failure
      }
    })
  }

  const handleHide = async (id, currentStatus) => {
    try {
      const newStatus = !currentStatus;
      // Optimistic UI update
      setAlumni(prev => prev.map(a => a.id === id ? { ...a, isHidden: newStatus } : a))

      // Apps Script API call (UPDATE handles partial fields in our Code.gs logic if we send the whole object or adapt)
      // Actually our Code.gs upsertAlumnus expects the full record or it clears fields. 
      // Let's find the full record first.
      const record = alumni.find(a => a.id === id);
      if (record) {
        await postToSheets('UPDATE', { ...record, isHidden: newStatus });
      }
    } catch (e) {
      showToast('Update failed. ' + e.message, 'error')
      fetchData() // Revert UI
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    
    // 1. Strict Validation: All fields are mandatory
    if (!formData.name || !formData.company || !formData.role || !formData.country || !formData.city || !formData.graduationYear || !formData.linkedin || !formData.location) {
      alert('All fields are mandatory. Please fill in every field, including the Location URL.')
      return
    }

    // 2. LinkedIn Validation
    const linkedinRegex = /^(https?:\/\/)?(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+\/?$/
    if (!linkedinRegex.test(formData.linkedin)) {
      alert('Please enter a valid LinkedIn URL (e.g., https://linkedin.com/in/username)')
      return
    }

    setSaving(true)
    setError('')

    try {
      // 3. Location Extraction / Geocoding Logic
      let coords = null
      
      // Attempt 1: Extract from Google Maps URL
      coords = extractCoordsFromGoogleMaps(formData.location)
      
      if (!coords) {
        console.log('Could not extract coordinates from URL, trying primary geocoding...')
        // Attempt 2: Primary Geocoding (Company + City + Country)
        const primaryQuery = `${formData.company}, ${formData.city}, ${formData.country}`
        coords = await geocode(primaryQuery)
      }
      
      if (!coords) {
        console.log('Primary geocoding failed, trying fallback geocoding...')
        // Attempt 3: Fallback Geocoding (City + Country)
        const fallbackQuery = `${formData.city}, ${formData.country}`
        coords = await geocode(fallbackQuery)
      }

      if (!coords) {
        throw new Error(`Location Validation Failed: The location could not be verified from the URL or the city/country provided.`)
      }

      // 4. Prepare Record
      const idToSave = formData.id || '' // Let backend generate sequential ID if empty
      const record = {
        ...formData,
        id: idToSave,
        lat: coords.lat,
        lng: coords.lng,
        graduationYear: formData.graduationYear ? Number(formData.graduationYear) : null,
        location: formData.location,
        isHidden: formData.isHidden || false,
        profilePhoto: formData.profilePhoto || ""
      }

      const action = editing === 'new' ? 'CREATE' : 'UPDATE'
      await postToSheets(action, record)
      
      setEditing(null)
      fetchData() // Refresh list
      showToast(editing === 'new' ? 'New record added successfully!' : 'Record updated successfully!')
    } catch (e) {
      setError(e.message)
      showToast(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const openForm = (record = null) => {
    if (record) {
      setFormData({
        ...record,
        graduationYear: record.graduationYear || '',
        linkedin: record.linkedin || '',
        location: record.location || ''
      })
    } else {
      setFormData({
        id: '', name: '', company: '', role: '',
        country: '', city: '', graduationYear: '', 
        linkedin: '', location: '',
        isHidden: false, profilePhoto: ""
      })
    }
    setEditing(record ? record.id : 'new')
  }

  const displayedAlumni = alumni.filter(a => showHiddenList ? a.isHidden : !a.isHidden)

  return (
    <div className="h-full overflow-y-auto bg-[#030712] text-slate-100 p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">Global Connect Admin</h1>
            <p className="text-slate-400 mt-1">Manage alumni records and globe data.</p>
          </div>
          <div className="flex gap-4">
            <button onClick={fetchData} className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors flex items-center justify-center" title="Refresh Data">
              <svg className={`h-5 w-5 ${loading ? 'animate-spin text-ieee-blue' : 'text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
            <button onClick={() => setShowHiddenList(!showHiddenList)} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
              {showHiddenList ? 'Active List' : 'Hide List'}
            </button>
            <Link to="/" className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
              View Globe
            </Link>
            <button onClick={() => openForm()} className="px-4 py-2 rounded-xl bg-ieee-blue text-white font-bold hover:bg-[#00528b] shadow-lg shadow-ieee-blue/20">
              + Add Alumni
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-200">
            {error}
          </div>
        )}

        {/* Data Table / Mobile Cards */}
        <div className="bg-[#0a192f]/50 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-xl">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Name</th>
                  <th className="px-6 py-4 font-medium">Role</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium text-center">Year</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr><td colSpan="5" className="p-8 text-center text-slate-500">Loading data...</td></tr>
                ) : displayedAlumni.length === 0 ? (
                  <tr><td colSpan="5" className="p-8 text-center text-slate-500">No records found.</td></tr>
                ) : displayedAlumni.map(a => (
                  <tr key={a.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-medium text-white">{a.name}</td>
                    <td className="px-6 py-4 text-slate-300">
                      <div className="font-medium">{a.company}</div>
                      <div className="text-xs text-slate-500">{a.role}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{a.city ? `${a.city}, ` : ''}{a.country}</td>
                    <td className="px-6 py-4 text-center text-slate-400">{a.graduationYear || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center gap-3">
                        {/* Edit */}
                        <button
                          onClick={() => openForm(a)}
                          className="p-2.5 rounded-xl border border-teal-500/30 bg-teal-500/5 text-teal-400 hover:bg-teal-500/10 hover:border-teal-500/50 transition-all shadow-[0_0_10px_rgba(20,184,166,0.1)]"
                          title="Edit"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </button>

                        {/* Visibility Toggle */}
                        <button
                          onClick={() => handleHide(a.id, a.isHidden)}
                          className={`p-2.5 rounded-xl border transition-all ${a.isHidden
                            ? 'border-orange-500/30 bg-orange-500/5 text-orange-400 hover:bg-orange-500/10'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                            }`}
                          title={a.isHidden ? "Unhide" : "Hide"}
                        >
                          {a.isHidden ? (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          )}
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="p-2.5 rounded-xl border border-red-500/30 bg-red-500/5 text-red-400 hover:bg-red-500/10 hover:border-red-500/50 transition-all"
                          title="Delete"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-white/5">
            {loading ? (
              <div className="p-8 text-center text-slate-500">Loading data...</div>
            ) : displayedAlumni.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No records found.</div>
            ) : displayedAlumni.map(a => (
              <div key={a.id} className="p-5 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-white font-bold">{a.name}</h3>
                    <p className="text-xs text-ieee-blue font-medium uppercase tracking-wider mt-1">Class of {a.graduationYear || 'N/A'}</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => openForm(a)}
                      className="p-2.5 rounded-xl border border-teal-500/30 bg-teal-500/5 text-teal-400 shadow-[0_0_10px_rgba(20,184,166,0.1)]"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleHide(a.id, a.isHidden)}
                      className={`p-2.5 rounded-xl border ${a.isHidden
                        ? 'border-orange-500/30 bg-orange-500/5 text-orange-400'
                        : 'border-white/10 bg-white/5 text-slate-400'
                        }`}
                    >
                      {a.isHidden ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(a.id)}
                      className="p-2.5 rounded-xl border border-red-500/30 bg-red-500/5 text-red-400"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Company</p>
                    <p className="text-slate-300 truncate">{a.company}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Role</p>
                    <p className="text-slate-300 truncate">{a.role}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Location</p>
                    <p className="text-slate-300">{a.city ? `${a.city}, ` : ''}{a.country}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-0 md:p-4">
          <div className="bg-[#0a192f] md:border md:border-white/10 md:rounded-3xl shadow-2xl w-full max-w-2xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-white/10 flex justify-between items-center sticky top-0 bg-[#0a192f] z-10">
              <h2 className="text-xl font-bold text-white">{editing === 'new' ? 'New Alumni Record' : 'Edit Alumni'}</h2>
              <button onClick={() => setEditing(null)} className="h-10 w-10 flex items-center justify-center rounded-full bg-white/5 text-slate-400 hover:text-white transition-colors">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-8 pb-12 md:pb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Full Name</label>
                  <input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Graduation Year</label>
                  <input type="number" value={formData.graduationYear} onChange={e => setFormData({ ...formData, graduationYear: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Company</label>
                  <input value={formData.company} onChange={e => setFormData({ ...formData, company: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Job Role</label>
                  <input value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Country</label>
                  <input required value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">City</label>
                  <input required value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">LinkedIn URL</label>
                  <input required value={formData.linkedin} onChange={e => setFormData({ ...formData, linkedin: e.target.value })} placeholder="https://linkedin.com/in/username" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Google Maps Location URL</label>
                  <input required value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} placeholder="https://www.google.com/maps/..." className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                  <p className="mt-2 ml-1 text-[10px] text-slate-500 italic">Example: https://www.google.com/maps/@23.1077,72.5936,15z</p>
                </div>
              </div>

              <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row justify-end gap-3 md:gap-4">
                <button type="button" disabled={saving} onClick={() => setEditing(null)} className="w-full md:w-auto px-8 py-4 rounded-2xl font-bold text-slate-300 hover:text-white hover:bg-white/5 transition-all disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={saving} className="w-full md:w-auto px-8 py-4 rounded-2xl bg-ieee-blue text-white font-bold hover:bg-[#00528b] shadow-lg shadow-ieee-blue/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                  {saving ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Saving...
                    </>
                  ) : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Toast Notification */}
      {toast.show && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className={`px-6 py-4 rounded-2xl backdrop-blur-xl border flex items-center gap-4 shadow-2xl min-w-[320px] ${
            toast.type === 'success' 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
              toast.type === 'success' ? 'bg-emerald-500/20' : 'bg-red-500/20'
            }`}>
              {toast.type === 'success' ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm tracking-wide">{toast.type === 'success' ? 'SUCCESS' : 'ERROR'}</p>
              <p className="text-white/80 text-xs mt-0.5">{toast.message}</p>
            </div>
            <button onClick={() => setToast({ ...toast, show: false })} className="text-white/20 hover:text-white transition-colors">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirm.show && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
          <div className="bg-[#0a192f] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="h-20 w-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
                <svg className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Confirm Delete</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{confirm.message}</p>
            </div>
            <div className="p-6 bg-white/5 flex gap-3">
              <button onClick={() => setConfirm({ ...confirm, show: false })} className="flex-1 px-6 py-4 rounded-2xl font-bold text-slate-300 hover:text-white hover:bg-white/5 transition-all">
                Cancel
              </button>
              <button onClick={() => { confirm.onConfirm(); setConfirm({ ...confirm, show: false }); }} className="flex-1 px-6 py-4 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 shadow-lg shadow-red-500/20 transition-all active:scale-95">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
