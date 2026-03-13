import { motion } from 'framer-motion'
import { CheckCircle, Circle, Clock, XCircle, Package, Lock } from 'lucide-react'

const STEPS = [
  { status: 'Submitted',    icon: Circle,       label: 'Submitted',    desc: 'Request raised' },
  { status: 'Under Review', icon: Clock,        label: 'Under Review', desc: 'Being reviewed' },
  { status: 'Approved',     icon: CheckCircle,  label: 'Approved',     desc: 'Decision made' },
  { status: 'Fulfilled',   icon: Package,      label: 'Fulfilled',    desc: 'Resource provided' },
  { status: 'Closed',       icon: Lock,         label: 'Closed',       desc: 'Complete' },
]

const STATUS_ORDER = ['Submitted', 'Under Review', 'Approved', 'Rejected', 'Fulfilled', 'Closed']

export default function RequestTimeline({ currentStatus }) {
  const isRejected = currentStatus === 'Rejected'
  const currentIdx = isRejected ? 1 : STATUS_ORDER.indexOf(currentStatus)

  return (
    <div className="flex flex-col gap-0">
      {STEPS.map((step, idx) => {
        const stepOrder = STATUS_ORDER.indexOf(step.status)
        const isDone = !isRejected && stepOrder < currentIdx
        const isCurrent = step.status === currentStatus
        const isFuture = !isDone && !isCurrent && !isRejected
        const Icon = step.icon

        return (
          <div key={step.status} className="flex items-start gap-4">
            {/* Connector line + icon */}
            <div className="flex flex-col items-center">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: isCurrent ? 1.15 : 1 }}
                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                  isDone
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                    : isCurrent
                    ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                    : 'bg-slate-800 border-slate-600 text-slate-600'
                }`}
              >
                <Icon size={15} />
              </motion.div>
              {idx < STEPS.length - 1 && (
                <div className={`w-0.5 h-8 transition-all ${isDone ? 'bg-emerald-500' : 'bg-slate-700'}`} />
              )}
            </div>

            {/* Label */}
            <div className="pt-1 pb-8">
              <p className={`text-sm font-medium ${isCurrent ? 'text-white' : isDone ? 'text-slate-300' : 'text-slate-600'}`}>
                {step.label}
              </p>
              <p className={`text-xs ${isDone || isCurrent ? 'text-slate-400' : 'text-slate-700'}`}>
                {step.desc}
              </p>
            </div>
          </div>
        )
      })}

      {/* Rejected state overlay */}
      {isRejected && (
        <div className="flex items-start gap-4 -mt-4">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-full flex items-center justify-center border-2 bg-red-500/20 border-red-400 text-red-400">
              <XCircle size={15} />
            </div>
          </div>
          <div className="pt-1">
            <p className="text-sm font-medium text-red-300">Rejected</p>
            <p className="text-xs text-slate-500">Request was not approved</p>
          </div>
        </div>
      )}
    </div>
  )
}
