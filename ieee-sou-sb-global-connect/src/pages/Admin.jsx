import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadAlumni } from '../services/alumniSource'
import { collection, doc, deleteDoc, setDoc } from 'firebase/firestore'
import { db } from '../services/firebase'

export default function Admin() {
  const [alumni, setAlumni] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  
  // Form State
  const [formData, setFormData] = useState({
    id: '', name: '', company: '', role: '', 
    country: '', city: '', graduationYear: '', skills: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const data = await loadAlumni()
      setAlumni(data)
    } catch (e) {
      setError('Failed to load data. ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return
    try {
      await deleteDoc(doc(db, 'global_alumni', id))
      setAlumni(prev => prev.filter(a => a.id !== id))
    } catch (e) {
      alert('Delete failed. Check Firebase config. ' + e.message)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const idToSave = formData.id || Date.now().toString()
    
    // Convert skills string to array
    const skillsArray = typeof formData.skills === 'string' 
      ? formData.skills.split(',').map(s => s.trim()).filter(Boolean)
      : formData.skills

    const record = {
      ...formData,
      id: idToSave,
      graduationYear: formData.graduationYear ? Number(formData.graduationYear) : null,
      skills: skillsArray,
      lat: formData.lat || 0,
      lng: formData.lng || 0
    }

    try {
      await setDoc(doc(db, 'global_alumni', idToSave), record)
      setEditing(null)
      fetchData() // Refresh list
    } catch (e) {
      alert('Save failed. Check Firebase config. ' + e.message)
    }
  }

  const openForm = (record = null) => {
    if (record) {
      setFormData({
        ...record,
        skills: Array.isArray(record.skills) ? record.skills.join(', ') : '',
        graduationYear: record.graduationYear || ''
      })
    } else {
      setFormData({
        id: '', name: '', company: '', role: '', 
        country: '', city: '', graduationYear: '', skills: '', lat: 0, lng: 0
      })
    }
    setEditing(record ? record.id : 'new')
  }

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
                ) : alumni.map(a => (
                  <tr key={a.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-medium text-white">{a.name}</td>
                    <td className="px-6 py-4 text-slate-300">
                      <div className="font-medium">{a.company}</div>
                      <div className="text-xs text-slate-500">{a.role}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{a.city ? `${a.city}, ` : ''}{a.country}</td>
                    <td className="px-6 py-4 text-center text-slate-400">{a.graduationYear || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => openForm(a)} className="text-blue-400 hover:text-blue-300 mr-4 font-medium">Edit</button>
                      <button onClick={() => handleDelete(a.id)} className="text-red-400 hover:text-red-300 font-medium">Delete</button>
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
            ) : alumni.map(a => (
              <div key={a.id} className="p-5 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-white font-bold">{a.name}</h3>
                    <p className="text-xs text-ieee-blue font-medium uppercase tracking-wider mt-1">Class of {a.graduationYear || 'N/A'}</p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => openForm(a)} className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button onClick={() => handleDelete(a.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400">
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
                  <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Graduation Year</label>
                  <input type="number" value={formData.graduationYear} onChange={e => setFormData({...formData, graduationYear: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Company</label>
                  <input value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Job Role</label>
                  <input value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Country</label>
                  <input required value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">City</label>
                  <input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Skills (comma separated)</label>
                  <input value={formData.skills} onChange={e => setFormData({...formData, skills: e.target.value})} placeholder="e.g. React, Node.js, AWS" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-ieee-blue transition-all" />
                </div>
              </div>
              
              <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row justify-end gap-3 md:gap-4">
                <button type="button" onClick={() => setEditing(null)} className="w-full md:w-auto px-8 py-4 rounded-2xl font-bold text-slate-300 hover:text-white hover:bg-white/5 transition-all">Cancel</button>
                <button type="submit" className="w-full md:w-auto px-8 py-4 rounded-2xl bg-ieee-blue text-white font-bold hover:bg-[#00528b] shadow-lg shadow-ieee-blue/20 transition-all active:scale-95">Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
