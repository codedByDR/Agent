import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  PlusCircle, Clock, CheckCircle, AlertCircle,
  TrendingUp, FileText, ArrowRight, RefreshCw
} from 'lucide-react'
import { listRequests } from '../../api/client'
import { StatusBadge, PriorityBadge } from '../Shared/Badges'
import RequestTimeline from '../Shared/RequestTimeline'
import { format } from 'date-fns'
import { useAuth } from '../../context/AuthContext'

function MetricCard({ label, value, icon: Icon, color, sub }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl p-5 flex items-center gap-4"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-slate-400">{label}</p>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
    </motion.div>
  )
}

export default function EmployeeDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listRequests({})
      setRequests(res.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const active = requests.filter((r) => !['Closed', 'Rejected'].includes(r.status))
  const today = new Date().toISOString().slice(0, 10)
  const dueToday = requests.filter((r) => r.target_resolution_date?.slice(0, 10) === today)
  const lastFulfilled = requests.filter((r) => r.status === 'Fulfilled').slice(-1)[0]
  const recentRequests = [...requests].slice(0, 5)

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Welcome banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(37,99,235,0.2) 0%, rgba(124,58,237,0.2) 100%)',
          border: '1px solid rgba(99,102,241,0.3)',
        }}
      >
        <div className="absolute right-6 top-6 opacity-10 text-9xl font-black text-blue-300 select-none">N</div>
        <h1 className="text-2xl font-bold text-white">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-slate-400 mt-1">Here's an overview of your workplace requests.</p>
        <button
          onClick={() => navigate('/requests/new')}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-medium text-white transition-colors"
        >
          <PlusCircle size={15} />
          Raise New Request
        </button>
      </motion.div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label="Active Requests"
          value={active.length}
          icon={TrendingUp}
          color="bg-blue-500/20 text-blue-400"
        />
        <MetricCard
          label="Due Today"
          value={dueToday.length}
          icon={Clock}
          color="bg-amber-500/20 text-amber-400"
        />
        <MetricCard
          label="Last Fulfilled"
          value={lastFulfilled ? format(new Date(lastFulfilled.created_date), 'dd MMM') : '—'}
          icon={CheckCircle}
          color="bg-emerald-500/20 text-emerald-400"
          sub={lastFulfilled?.request_number}
        />
      </div>

      {/* Active requests with timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Recent Requests</h2>
            <div className="flex gap-2">
              <button onClick={load} className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors">
                <RefreshCw size={14} />
              </button>
              <Link to="/requests" className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
                View all <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : recentRequests.length === 0 ? (
            <div className="rounded-2xl p-12 text-center" style={{ border: '1px dashed rgba(255,255,255,0.1)' }}>
              <FileText className="mx-auto mb-3 text-slate-600" size={32} />
              <p className="text-slate-500">No requests yet.</p>
              <button onClick={() => navigate('/requests/new')} className="mt-3 text-blue-400 text-sm hover:underline">
                Raise your first request →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentRequests.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => navigate(`/requests/${r.id}`)}
                  className="flex items-center gap-4 p-4 rounded-xl cursor-pointer hover:bg-white/5 transition-all group"
                  style={{ border: '1px solid rgba(255,255,255,0.06)' }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono text-blue-400">{r.request_number}</span>
                      <PriorityBadge priority={r.priority} />
                    </div>
                    <p className="text-sm text-white truncate mt-0.5">{r.short_description}</p>
                    <p className="text-xs text-slate-500">{r.request_type_name}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={r.status} />
                    <span className="text-xs text-slate-600">
                      {format(new Date(r.created_date), 'dd MMM')}
                    </span>
                  </div>
                  <ArrowRight size={14} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Timeline panel for most recent active request */}
        {active.length > 0 && (
          <div
            className="rounded-2xl p-5"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <h2 className="text-sm font-semibold text-white mb-4">Latest Request Progress</h2>
            <p className="text-xs text-blue-400 font-mono mb-1">{active[0].request_number}</p>
            <p className="text-xs text-slate-400 mb-4 truncate">{active[0].short_description}</p>
            <RequestTimeline currentStatus={active[0].status} />
          </div>
        )}
      </div>
    </div>
  )
}
