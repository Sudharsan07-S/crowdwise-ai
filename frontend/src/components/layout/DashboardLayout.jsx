import {
  CalendarRange,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { ROLE_LIST, ROLE_METADATA, USER_ROLES } from '../../constants/roles'
import { useAuth } from '../../context/useAuth'
import { Badge } from '../common/Badge'
import { BrandLogo } from '../common/BrandLogo'
import { Button } from '../common/Button'

const ROLE_ICONS = {
  [USER_ROLES.VISITOR]: Compass,
  [USER_ROLES.ORGANIZER]: CalendarRange,
  [USER_ROLES.ADMIN]: ShieldCheck,
}

/**
 * Responsive application shell for Visitor, Event Organizer, and Administrator dashboards.
 */
export function DashboardLayout({ currentRole, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const navigate = useNavigate()
  const { user, switchRole, logout } = useAuth()

  const roleInfo = ROLE_METADATA[currentRole] ?? ROLE_METADATA[USER_ROLES.VISITOR]

  const handleRoleSwitch = (targetRole) => {
    switchRole(targetRole)
    setSidebarOpen(false)
    navigate(ROLE_METADATA[targetRole].dashboardPath)
  }

  const handleSignOut = () => {
    logout()
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <BrandLogo to="/" dark size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Role Dashboards
          </p>
          <nav className="mt-2 space-y-1">
            {ROLE_LIST.map((role) => {
              const Icon = ROLE_ICONS[role.id] ?? LayoutDashboard
              return (
                <NavLink
                  key={role.id}
                  to={role.dashboardPath}
                  onClick={() => {
                    switchRole(role.id)
                    setSidebarOpen(false)
                  }}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600/20 text-cyan-300 ring-1 ring-cyan-400/30'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{role.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-white/10 bg-navy-900/80 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <UserCheck className="h-4 w-4" />
            <span>{user ? `Signed in: ${ROLE_METADATA[user.role]?.shortLabel}` : 'Guest Mode'}</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            {user
              ? `${user.email} • Connected to Express API, database & Scikit-learn ML.`
              : 'Sign in or register to create events, log queue data, or manage admin governance.'}
          </p>
        </div>
      </div>

      <div className="space-y-2 border-t border-white/10 p-3.5">
        <Button to="/" variant="ghostDark" size="sm" className="w-full justify-start">
          <Home className="h-4 w-4" />
          Back to Landing Page
        </Button>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>{user ? 'Sign Out' : 'Sign In'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold text-navy-950">{roleInfo.label} Portal</span>
              <Badge variant="neutral" className="hidden sm:inline-flex">
                {roleInfo.badgeText}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex">
              {ROLE_LIST.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSwitch(role.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    currentRole === role.id
                      ? 'bg-navy-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-navy-950'
                  }`}
                >
                  {role.shortLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
              <span className={`h-2 w-2 rounded-full ${user ? 'bg-emerald-500' : 'bg-cyan-500'}`} />
              <span className="max-w-[140px] truncate font-medium text-slate-700">
                {user?.name ?? 'Guest'}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
