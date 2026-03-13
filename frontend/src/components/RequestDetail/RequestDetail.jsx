import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Download, Edit, CheckCircle, XCircle,
  Package, Lock, MessageSquare, Clock, Send, User, FileDown
} from 'lucide-react'
import {
  getRequest, moveToReview, approveRequest, rejectRequest,
  fulfillRequest, closeRequest, addComment
} from '../../api/client'
import { StatusBadge, PriorityBadge } from '../Shared/Badges'
import RequestTimeline from '../Shared/RequestTimeline'
import { format } from 'date-fns'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

function ActionModal({ title, desc, onConfirm, onCancel, requireComment = true, color = 'blue' }) {
  const [comment, setComment] = useState('')
  const colorMap = { blue: 'bg-blue-600', red: 'bg-red-600', emerald: 'bg-emerald-600', purple: 'bg-purple-600' }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl p-6 space-y-4"
        style={{ background: 'rgba(15,23,42,0.98)', border: '1px solid rgba(255,255,255,0.12)' }}
      >
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="text-sm text-slate-400">{desc}</p>
        {requireComment && (
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add your comments / reason… (required)"
            rows={3}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
          />
        )}
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2 rounded-xl border border-white/10 text-slate-400 hover:bg-white/5 text-sm">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(comment)}
            disabled={requireComment && !comment.trim()}
            className={`flex-1 py-2 rounded-xl text-white text-sm font-medium disabled:opacity-40 ${colorMap[color]} hover:opacity-90`}
          >
            Confirm
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

const ACTION_TYPE_LABELS = {
  creation: 'Created',
  status_change: 'Status Changed',
  comment: 'Comment',
  approval: 'Approved',
  rejection: 'Rejected',
  fulfillment: 'Fulfilled',
  closure: 'Closed',
  edit: 'Edited',
}

export default function RequestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [req, setReq] = useState(null)
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [commentText, setCommentText] = useState('')
  const [commenting, setCommenting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getRequest(id)
      setReq(res.data)
    } catch {
      toast.error('Request not found')
      navigate('/requests')
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

  useEffect(() => { load() }, [load])

  const handleAction = async (action, comment = '') => {
    setModal(null)
    try {
      let res
      switch (action) {
        case 'review': res = await moveToReview(req.id); break
        case 'approve': res = await approveRequest(req.id, comment); break
        case 'reject': res = await rejectRequest(req.id, comment); break
        case 'fulfill': res = await fulfillRequest(req.id, comment); break
        case 'close': res = await closeRequest(req.id); break
      }
      setReq(res.data)
      toast.success('Action completed successfully!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed')
    }
  }

  const handleComment = async () => {
    if (!commentText.trim()) return
    setCommenting(true)
    try {
      await addComment(req.id, commentText)
      setCommentText('')
      await load()
      toast.success('Comment added')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add comment')
    } finally {
      setCommenting(false)
    }
  }

  const isApproverOrAdmin = ['approver', 'admin'].includes(user?.role)
  const isClosed = req?.status === 'Closed'

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-4">
        {Array(4).fill(0).map((_, i) => (
          <div key={i} className="h-20 rounded-xl bg-white/5 animate-pulse" />
        ))}
      </div>
    )
  }

  if (!req) return null

  return (
    <>
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Back + header */}
        <div className="flex items-start gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 text-slate-400 transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-blue-400 text-sm">{req.request_number}</span>
              <StatusBadge status={req.status} />
              <PriorityBadge priority={req.priority} />
            </div>
            <h1 className="text-xl font-bold text-white">{req.short_description}</h1>
            <p className="text-sm text-slate-400 mt-0.5">{req.request_type_name}</p>
          </div>
          {/* PDF export */}
          <a
            href={`/api/export/request/${req.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 text-sm transition-colors"
          >
            <FileDown size={15} />
            <span className="hidden sm:inline">Export PDF</span>
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Metadata card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl p-5 grid grid-cols-2 gap-4"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              {[
                { label: 'Requester', value: req.requester_name, icon: User },
                { label: 'Approver', value: req.approver_name || '—', icon: CheckCircle },
                { label: 'Created', value: format(new Date(req.created_date), 'dd MMM yyyy'), icon: Clock },
                { label: 'Requested By', value: format(new Date(req.requested_date), 'dd MMM yyyy'), icon: Clock },
                { label: 'Target Date', value: format(new Date(req.target_resolution_date), 'dd MMM yyyy'), icon: Clock },
                { label: 'Approved', value: req.approved_date ? format(new Date(req.approved_date), 'dd MMM yyyy') : '—', icon: CheckCircle },
                { label: 'Fulfilled', value: req.fulfilled_date ? format(new Date(req.fulfilled_date), 'dd MMM yyyy') : '—', icon: Package },
                { label: 'Closed', value: req.closed_date ? format(new Date(req.closed_date), 'dd MMM yyyy') : '—', icon: Lock },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-start gap-2">
                  <Icon size={13} className="text-slate-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="text-sm text-white font-medium">{value}</p>
                  </div>
                </div>
              ))}
            </motion.div>

            {/* Justification */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl p-5"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Justification</h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{req.justification}</p>
            </motion.div>

            {/* Actions */}
            {!isClosed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-2xl p-5 space-y-3"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Actions</h3>
                <div className="flex flex-wrap gap-2">
                  {/* Employee actions */}
                  {req.status === 'Submitted' && req.requester_id === user?.id && (
                    <button
                      onClick={() => navigate(`/requests/${req.id}/edit`)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 text-sm transition-colors"
                    >
                      <Edit size={14} /> Edit
                    </button>
                  )}
                  {req.status === 'Rejected' && req.requester_id === user?.id && (
                    <button
                      onClick={() => navigate(`/requests/new`)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-300 hover:bg-blue-600/30 text-sm transition-colors"
                    >
                      <Edit size={14} /> Re-submit
                    </button>
                  )}
                  {req.status === 'Fulfilled' && (req.requester_id === user?.id || isApproverOrAdmin) && (
                    <button
                      onClick={() => setModal('close')}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-600/20 border border-slate-500/30 text-slate-300 hover:bg-slate-600/30 text-sm transition-colors"
                    >
                      <Lock size={14} /> Close Request
                    </button>
                  )}

                  {/* Approver/Admin actions */}
                  {isApproverOrAdmin && req.status === 'Submitted' && (
                    <button
                      onClick={() => handleAction('review')}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/30 text-sm transition-colors"
                    >
                      <Clock size={14} /> Move to Review
                    </button>
                  )}
                  {isApproverOrAdmin && req.status === 'Under Review' && (
                    <>
                      <button
                        onClick={() => setModal('approve')}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-600/30 text-sm transition-colors"
                      >
                        <CheckCircle size={14} /> Approve
                      </button>
                      <button
                        onClick={() => setModal('reject')}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30 text-sm transition-colors"
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </>
                  )}
                  {isApproverOrAdmin && (req.status === 'Approved' || req.status === 'Under Review') && (
                    <button
                      onClick={() => setModal('fulfill')}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 text-sm transition-colors"
                    >
                      <Package size={14} /> Mark Fulfilled
                    </button>
                  )}
                  {isApproverOrAdmin && req.status === 'Submitted' && (
                    <button
                      onClick={() => setModal('reject')}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/20 border border-red-500/30 text-red-300 hover:bg-red-600/30 text-sm transition-colors"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {/* Comments thread */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-2xl p-5 space-y-4"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <MessageSquare size={13} /> Activity History ({req.comments.length})
              </h3>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                {req.comments.map((c, i) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex gap-3"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex-shrink-0 flex items-center justify-center">
                      <span className="text-xs font-bold text-white">{c.author_name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-white">{c.author_name}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                          c.action_type === 'approval' ? 'bg-emerald-500/20 text-emerald-400' :
                          c.action_type === 'rejection' ? 'bg-red-500/20 text-red-400' :
                          c.action_type === 'fulfillment' ? 'bg-purple-500/20 text-purple-400' :
                          c.action_type === 'closure' ? 'bg-slate-500/20 text-slate-400' :
                          'bg-white/5 text-slate-500'
                        }`}>
                          {ACTION_TYPE_LABELS[c.action_type] || c.action_type}
                        </span>
                        <span className="text-xs text-slate-600 ml-auto">
                          {format(new Date(c.timestamp), 'dd MMM, HH:mm')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{c.content}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Add comment */}
              {!isClosed && (
                <div className="flex gap-2 pt-2 border-t border-white/8">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleComment()}
                    placeholder="Add a comment…"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={handleComment}
                    disabled={!commentText.trim() || commenting}
                    className="p-2 rounded-xl bg-blue-600 text-white disabled:opacity-40 hover:bg-blue-500 transition-colors"
                  >
                    <Send size={15} />
                  </button>
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar: timeline */}
          <div
            className="rounded-2xl p-5"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5">Progress</h3>
            <RequestTimeline currentStatus={req.status} />
          </div>
        </div>
      </div>

      {/* Action modals */}
      <AnimatePresence>
        {modal === 'approve' && (
          <ActionModal
            title="Approve Request"
            desc="Add your approval comments. This will move the request to Approved status."
            onConfirm={(c) => handleAction('approve', c)}
            onCancel={() => setModal(null)}
            color="emerald"
          />
        )}
        {modal === 'reject' && (
          <ActionModal
            title="Reject Request"
            desc="Provide a clear reason for rejection. This is mandatory."
            onConfirm={(c) => handleAction('reject', c)}
            onCancel={() => setModal(null)}
            color="red"
          />
        )}
        {modal === 'fulfill' && (
          <ActionModal
            title="Mark as Fulfilled"
            desc="Confirm that the requested resource/access has been provided."
            onConfirm={(c) => handleAction('fulfill', c)}
            onCancel={() => setModal(null)}
            color="blue"
            requireComment={false}
          />
        )}
        {modal === 'close' && (
          <ActionModal
            title="Close Request"
            desc="This will make the request read-only and archive it."
            onConfirm={() => handleAction('close')}
            onCancel={() => setModal(null)}
            color="blue"
            requireComment={false}
          />
        )}
      </AnimatePresence>
    </>
  )
}
