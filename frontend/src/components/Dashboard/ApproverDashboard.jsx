import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle, Clock, CheckCircle, TrendingUp,
  ArrowRight, RefreshCw, Zap, Download
} from 'lucide-react'
import { listRequests, moveToReview, getRequestTypes } from '../../api/client'
import { StatusBadge, PriorityBadge } from '../Shared/Badges'
import { format } from 'date-fns'

function MetricCard({ label, value, icon: Icon, color, urgent }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl p-5 flex items-center gap-4 ${urgent ? 'ring-1 ring-red-500/40' : ''}`}
      style={{ background: urgent ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.04)', border: `1px solid ${urgent ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.08)'}` }}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-slate-400">{label}</p>
      </div>
    </motion.div>
  )
}

export default function ApproverDashboard() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ status: '', priority: '', type_id: '' })
  const [types, setTypes] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [reqRes, typeRes] = await Promise.all([listRequests({}), getRequestTypes()])
      setRequests(reqRes.data)
      setTypes(typeRes.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const urgent = requests.filter((r) => r.priority === 'High' && !['Closed', 'Fulfilled', 'Rejected'].includes(r.status))
  const pending = requests.filter((r) => r.status === 'Submitted')
  const underReview = requests.filter((r) => r.status === 'Under Review')
  const resolved = requests.filter((r) => ['Fulfilled', 'Closed'].includes(r.status))

  const filtered = requests.filter((r) => {
    if (filter.status && r.status !== filter.status) return false
    if (filter.priority && r.priority !== filter.priority) return false
    if (filter.type_id && r.request_type_id !== Number(filter.type_id)) return false
    return true
  })

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Urgent queue */}
      {urgent.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-5"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Zap className="text-red-400" size={18} />
            <h2 className="font-semibold text-red-300">Urgent Actions Required ({urgent.length})</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {urgent.map((r) => (
              <div
                key={r.id}
                onClick={() => navigate(`/requests/${r.id}`)}
                className="flex items-center gap-3 p-3 rounded-xl cursor-pointer hover:bg-red-500/10 transition-all"
                style={{ border: '1px solid rgba(239,68,68,0.2)' }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono text-red-400">{r.request_number}</p>
                  <p className="text-sm text-white truncate">{r.short_description}</p>
                  <p className="text-xs text-slate-500">{r.requester_name}</p>
                </div>
                <StatusBadge status={r.status} />
                <ArrowRight size={14} className="text-red-400 flex-shrink-0" />
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Pending Submission" value={pending.length} icon={Clock} color="bg-blue-500/20 text-blue-400" />
        <MetricCard label="Under Review" value={underReview.length} icon={TrendingUp} color="bg-amber-500/20 text-amber-400" />
        <MetricCard label="Urgent / High" value={urgent.length} icon={AlertTriangle} color="bg-red-500/20 text-red-400" urgent={urgent.length > 0} />
        <MetricCard label="Resolved Total" value={resolved.length} icon={CheckCircle} color="bg-emerald-500/20 text-emerald-400" />
      </div>

      {/* Register table */}
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5"
          style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <h2 className="font-semibold text-white">Request Register</h2>
          <div className="flex flex-wrap gap-2 items-center">
            {/* Filters */}
            <select
              value={filter.type_id}
              onChange={(e) => setFilter((f) => ({ ...f, type_id: e.target.value }))}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Types</option>
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select
              value={filter.status}
              onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              {['Submitted','Under Review','Approved','Rejected','Fulfilled','Closed'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={filter.priority}
              onChange={(e) => setFilter((f) => ({ ...f, priority: e.target.value }))}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <button onClick={load} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
              <RefreshCw size={14} />
            </button>
            {/* Export buttons */}
            <a
              href={`/api/export/register/csv`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs hover:bg-emerald-600/30 transition-colors"
            >
              <Download size={12} /> CSV
            </a>
            <a
              href={`/api/export/register/excel`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg text-xs hover:bg-blue-600/30 transition-colors"
            >
              <Download size={12} /> Excel
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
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
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-600">
                    No requests found.
                  </td>
                </tr>
              ) : (
                filtered.map((r, i) => (
                  <motion.tr
                    key={r.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    onClick={() => navigate(`/requests/${r.id}`)}
                    className="cursor-pointer hover:bg-white/3 transition-colors"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                  >
                    <td className="px-4 py-3 font-mono text-blue-400 text-xs">{r.request_number}</td>
                    <td className="px-4 py-3 text-slate-300 text-xs">{r.request_type_name}</td>
                    <td className="px-4 py-3 text-slate-300 text-xs">{r.requester_name}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={r.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {format(new Date(r.created_date), 'dd MMM yyyy')}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {format(new Date(r.target_resolution_date), 'dd MMM yyyy')}
                    </td>
                    <td className="px-4 py-3">
                      <ArrowRight size={14} className="text-slate-600" />
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
