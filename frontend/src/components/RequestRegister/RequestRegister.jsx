import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Search, Download, RefreshCw, ArrowRight, SlidersHorizontal } from 'lucide-react'
import { listRequests, getRequestTypes } from '../../api/client'
import { StatusBadge, PriorityBadge } from '../Shared/Badges'
import { format } from 'date-fns'
import { useAuth } from '../../context/AuthContext'
import DatePicker from 'react-datepicker'

export default function RequestRegister() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState({
    request_type_id: '',
    status: '',
    priority: '',
    from_date: null,
    to_date: null,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filters.request_type_id) params.request_type_id = filters.request_type_id
      if (filters.status) params.status = filters.status
      if (filters.priority) params.priority = filters.priority
      if (filters.from_date) params.from_date = filters.from_date.toISOString()
      if (filters.to_date) params.to_date = filters.to_date.toISOString()
      if (search) params.search = search
      const res = await listRequests(params)
      setRequests(res.data)
    } finally {
      setLoading(false)
    }
  }, [filters, search])

  useEffect(() => {
    getRequestTypes().then((r) => setTypes(r.data))
  }, [])

  useEffect(() => {
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
  }, [load])

  const inputClass = "bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold text-white">Request Register</h1>
        <div className="flex items-center gap-2">
          {user?.role !== 'employee' && (
            <>
              <a href="/api/export/register/csv" target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs hover:bg-emerald-600/30 transition-colors">
                <Download size={12} /> CSV
              </a>
              <a href="/api/export/register/excel" target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg text-xs hover:bg-blue-600/30 transition-colors">
                <Download size={12} /> Excel
              </a>
            </>
          )}
          <button onClick={() => setShowFilters((s) => !s)}
            className={`p-1.5 rounded-lg transition-colors ${showFilters ? 'bg-blue-600/20 text-blue-400' : 'hover:bg-white/10 text-slate-400'}`}>
            <SlidersHorizontal size={15} />
          </button>
          <button onClick={load} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 transition-colors">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by ID or description…"
          className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all"
        />
      </div>

      {/* Filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          <select value={filters.request_type_id}
            onChange={(e) => setFilters((f) => ({ ...f, request_type_id: e.target.value }))}
            className={inputClass}>
            <option value="">All Types</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className={inputClass}>
            <option value="">All Statuses</option>
            {['Submitted','Under Review','Approved','Rejected','Fulfilled','Closed'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
            className={inputClass}>
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <DatePicker selected={filters.from_date}
            onChange={(d) => setFilters((f) => ({ ...f, from_date: d }))}
            placeholderText="From date"
            className={`${inputClass} w-full`} dateFormat="dd MMM yyyy" />
          <DatePicker selected={filters.to_date}
            onChange={(d) => setFilters((f) => ({ ...f, to_date: d }))}
            placeholderText="To date"
            className={`${inputClass} w-full`} dateFormat="dd MMM yyyy" />
        </motion.div>
      )}

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Request ID','Type','Requester','Priority','Status','Created','Target Date',''].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(8).fill(0).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-white/5 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-600">
                    {search ? 'No results found.' : 'No requests yet.'}
                  </td>
                </tr>
              ) : (
                requests.map((r, i) => (
                  <motion.tr
                    key={r.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    onClick={() => navigate(`/requests/${r.id}`)}
                    className="cursor-pointer hover:bg-white/3 transition-colors group"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                  >
                    <td className="px-4 py-3 font-mono text-blue-400 text-xs">{r.request_number}</td>
                    <td className="px-4 py-3 text-slate-300 text-xs max-w-[140px] truncate">{r.request_type_name}</td>
                    <td className="px-4 py-3 text-slate-300 text-xs">{r.requester_name}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={r.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {format(new Date(r.created_date), 'dd MMM yyyy')}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {format(new Date(r.target_resolution_date), 'dd MMM yyyy')}
                    </td>
                    <td className="px-4 py-3">
                      <ArrowRight size={14} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-white/8 text-xs text-slate-600">
          {requests.length} request{requests.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  )
}
