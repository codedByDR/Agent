// Status badge colours & labels
export const STATUS_CONFIG = {
  'Submitted':    { bg: 'bg-blue-500/20',   text: 'text-blue-300',   border: 'border-blue-500/30',   dot: 'bg-blue-400' },
  'Under Review': { bg: 'bg-amber-500/20',  text: 'text-amber-300',  border: 'border-amber-500/30',  dot: 'bg-amber-400' },
  'Approved':     { bg: 'bg-emerald-500/20',text: 'text-emerald-300',border: 'border-emerald-500/30',dot: 'bg-emerald-400' },
  'Rejected':     { bg: 'bg-red-500/20',    text: 'text-red-300',    border: 'border-red-500/30',    dot: 'bg-red-400' },
  'Fulfilled':    { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-500/30', dot: 'bg-purple-400' },
  'Closed':       { bg: 'bg-slate-500/20',  text: 'text-slate-400',  border: 'border-slate-500/30',  dot: 'bg-slate-400' },
}

export const PRIORITY_CONFIG = {
  High:   { bg: 'bg-red-500/20',    text: 'text-red-300',    border: 'border-red-500/30' },
  Medium: { bg: 'bg-amber-500/20',  text: 'text-amber-300',  border: 'border-amber-500/30' },
  Low:    { bg: 'bg-emerald-500/20',text: 'text-emerald-300',border: 'border-emerald-500/30' },
}

export function StatusBadge({ status }) {
  const c = STATUS_CONFIG[status] || STATUS_CONFIG['Submitted']
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${c.bg} ${c.text} ${c.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {status}
    </span>
  )
}

export function PriorityBadge({ priority }) {
  const c = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG['Medium']
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${c.bg} ${c.text} ${c.border}`}>
      {priority}
    </span>
  )
}
