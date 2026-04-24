import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home.jsx'

function AdminPlaceholder() {
  return (
    <div className="min-h-screen bg-ieee-darkBg px-6 py-10 text-slate-100">
      <div className="mx-auto w-full max-w-3xl rounded-3xl border border-white/10 bg-white/5 p-6 shadow-glass backdrop-blur-glass">
        <div className="text-xl font-semibold text-white">Admin (next)</div>
        <div className="mt-2 text-sm text-slate-200/70">
          Admin panel + Firestore CRUD will be connected after we finish the data import pipeline.
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/admin" element={<AdminPlaceholder />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
