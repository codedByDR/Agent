import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, FileText, PlusCircle, LogOut, Settings, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import NilaAvatar from '../Nila/NilaAvatar'

const navLinks = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['employee', 'approver', 'admin'] },
  { path: '/requests', label: 'Requests', icon: FileText, roles: ['employee', 'approver', 'admin'] },
  { path: '/requests/new', label: 'New Request', icon: PlusCircle, roles: ['employee', 'admin'] },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const visibleLinks = navLinks.filter((l) => l.roles.includes(user?.role))

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16"
      style={{ background: 'rgba(8,15,30,0.8)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between px-6">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-3 group">
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500 rounded-full blur-md opacity-30 group-hover:opacity-50 transition-opacity" />
            <NilaAvatar size={36} />
          </div>
          <div>
            <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Nila
            </span>
            <p className="text-xs text-slate-500 -mt-1 hidden sm:block">Workplace Management</p>
          </div>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1">
          {visibleLinks.map((link) => {
            const Icon = link.icon
            const active = location.pathname === link.path
            return (
              <Link key={link.path} to={link.path}>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <Icon size={15} />
                  {link.label}
                </motion.div>
              </Link>
            )
          })}
        </nav>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <span className="text-xs font-bold text-white">{user?.name?.[0]?.toUpperCase()}</span>
            </div>
            <span className="text-sm text-slate-300 hidden sm:block">{user?.name}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full text-slate-400 bg-white/5 capitalize hidden sm:block`}>
              {user?.role}
            </span>
            <ChevronDown size={14} className="text-slate-500" />
          </button>

          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute right-0 top-12 w-48 rounded-xl overflow-hidden shadow-2xl"
              style={{ background: 'rgba(15,23,42,0.98)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <div className="px-4 py-3 border-b border-white/10">
                <p className="text-sm font-medium text-white">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut size={14} />
                Sign Out
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </header>
  )
}
