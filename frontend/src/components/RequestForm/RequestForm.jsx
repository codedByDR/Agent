import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Send, AlertCircle, Calendar, FileText, AlignLeft, Tag } from 'lucide-react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { createRequest, updateRequest, getRequestTypes } from '../../api/client'
import toast from 'react-hot-toast'
import { useNila } from '../../context/NilaContext'

const PRIORITY_OPTIONS = [
  { value: 'High',   label: 'High',   color: 'text-red-400',     bg: 'bg-red-500/20',    border: 'border-red-500/40' },
  { value: 'Medium', label: 'Medium', color: 'text-amber-400',   bg: 'bg-amber-500/20',  border: 'border-amber-500/40' },
  { value: 'Low',    label: 'Low',    color: 'text-emerald-400', bg: 'bg-emerald-500/20',border: 'border-emerald-500/40' },
]

function Field({ label, icon: Icon, error, children }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
        {Icon && <Icon size={12} />}
        {label}
      </label>
      {children}
      {error && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle size={11} /> {error}
        </p>
      )}
    </div>
  )
}

export default function RequestForm({ editRequest = null }) {
  const navigate = useNavigate()
  const { pendingPrefill, setPendingPrefill } = useNila()

  const [types, setTypes] = useState([])
  const [form, setForm] = useState({
    request_type_id: editRequest?.request_type_id || '',
    short_description: editRequest?.short_description || '',
    justification: editRequest?.justification || '',
    priority: editRequest?.priority || 'Medium',
    requested_date: editRequest?.requested_date ? new Date(editRequest.requested_date) : new Date(),
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getRequestTypes().then((res) => setTypes(res.data))
  }, [])

  // Apply prefill from Nila
  useEffect(() => {
    if (pendingPrefill) {
      setForm((f) => ({
        ...f,
        ...(pendingPrefill.request_type_id ? { request_type_id: pendingPrefill.request_type_id } : {}),
        ...(pendingPrefill.priority ? { priority: pendingPrefill.priority } : {}),
        ...(pendingPrefill.short_description ? { short_description: pendingPrefill.short_description } : {}),
      }))
      setPendingPrefill(null)
      toast.success('Nila pre-filled some fields for you!')
    }
  }, [pendingPrefill, setPendingPrefill])

  const validate = () => {
    const e = {}
    if (!form.request_type_id) e.request_type_id = 'Please select a request type'
    if (!form.short_description.trim()) e.short_description = 'Short description is required'
    if (form.short_description.length > 255) e.short_description = 'Max 255 characters'
    if (!form.justification.trim()) e.justification = 'Justification is required'
    if (!form.requested_date) e.requested_date = 'Please select a date'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        request_type_id: Number(form.request_type_id),
        requested_date: form.requested_date.toISOString(),
      }
      if (editRequest) {
        await updateRequest(editRequest.id, payload)
        toast.success('Request updated successfully!')
        navigate(`/requests/${editRequest.id}`)
      } else {
        const res = await createRequest(payload)
        toast.success(`Request ${res.data.request_number} created!`)
        navigate(`/requests/${res.data.id}`)
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all"

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl overflow-hidden"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/8"
          style={{ background: 'linear-gradient(135deg, rgba(37,99,235,0.1) 0%, rgba(124,58,237,0.1) 100%)' }}>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText size={20} className="text-blue-400" />
            {editRequest ? 'Edit Request' : 'New Workplace Request'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {editRequest ? `Editing ${editRequest.request_number}` : 'Fill in the details below. Nila will guide you.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Request Type */}
          <Field label="Request Type" icon={Tag} error={errors.request_type_id}>
            <select
              value={form.request_type_id}
              onChange={(e) => setForm((f) => ({ ...f, request_type_id: e.target.value }))}
              className={`${inputClass} ${errors.request_type_id ? 'border-red-500/50' : ''}`}
            >
              <option value="">Select a request type…</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} {t.requires_approval ? '(Requires Approval)' : '(Auto-Approved)'}
                </option>
              ))}
            </select>
          </Field>

          {/* Priority */}
          <Field label="Priority" icon={AlertCircle}>
            <div className="flex gap-3">
              {PRIORITY_OPTIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, priority: p.value }))}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                    form.priority === p.value
                      ? `${p.bg} ${p.color} ${p.border}`
                      : 'bg-white/5 text-slate-500 border-white/10 hover:bg-white/8'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </Field>

          {/* Short description */}
          <Field label="Short Description" icon={FileText} error={errors.short_description}>
            <input
              type="text"
              value={form.short_description}
              onChange={(e) => setForm((f) => ({ ...f, short_description: e.target.value }))}
              placeholder="One-line summary of what you need…"
              maxLength={255}
              className={`${inputClass} ${errors.short_description ? 'border-red-500/50' : ''}`}
            />
            <p className="text-xs text-slate-600 text-right">{form.short_description.length}/255</p>
          </Field>

          {/* Justification */}
          <Field label="Detailed Justification" icon={AlignLeft} error={errors.justification}>
            <textarea
              value={form.justification}
              onChange={(e) => setForm((f) => ({ ...f, justification: e.target.value }))}
              placeholder="Explain why you need this resource and its business impact…"
              rows={4}
              className={`${inputClass} resize-none ${errors.justification ? 'border-red-500/50' : ''}`}
            />
          </Field>

          {/* Requested Date */}
          <Field label="Requested By Date" icon={Calendar} error={errors.requested_date}>
            <DatePicker
              selected={form.requested_date}
              onChange={(date) => setForm((f) => ({ ...f, requested_date: date }))}
              minDate={new Date()}
              dateFormat="dd MMM yyyy"
              className={`${inputClass} ${errors.requested_date ? 'border-red-500/50' : ''}`}
              placeholderText="Select date…"
              wrapperClassName="w-full"
            />
          </Field>

          {/* Target date preview */}
          {form.request_type_id && form.priority && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-xs"
              style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}
            >
              <Calendar size={12} className="text-blue-400" />
              <span className="text-blue-300">
                Target resolution date will be calculated automatically based on request type turnaround + priority offset.
              </span>
            </motion.div>
          )}

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:bg-white/5 text-sm transition-colors"
            >
              Cancel
            </button>
            <motion.button
              type="submit"
              disabled={submitting}
              whileTap={{ scale: 0.98 }}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? (
                <>
                  <motion.div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                    animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} />
                  Submitting…
                </>
              ) : (
                <>
                  <Send size={15} />
                  {editRequest ? 'Update Request' : 'Submit Request'}
                </>
              )}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
